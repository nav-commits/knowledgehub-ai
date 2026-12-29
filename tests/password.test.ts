import { afterEach, expect, test, vi } from "vitest";
import { passwordAction } from "../src/lib/password";
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { value: jar.get(name) } : undefined,
    getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
    set: (name: string, value: string) =>
      value ? jar.set(name, value) : jar.delete(name),
    delete: (name: string) => jar.delete(name),
  }),
}));
vi.mock("../src/lib/db", () => ({ count: async () => {} }));
vi.mock("../src/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/config")>()),
  local: false,
}));
afterEach(() => {
  jar.clear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
function fixture() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "fixture-public-key");
  const user = {
    id: crypto.randomUUID(),
    email: "test@example.org",
    email_confirmed_at: new Date().toISOString(),
  };
  const requests: string[] = [];
  const session = {
    user,
    access_token: crypto.randomUUID(),
    refresh_token: crypto.randomUUID(),
    expires_in: 3600,
    token_type: "bearer",
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.split("/").at(-1);
    requests.push(init.method + " " + path);
    if (path === "recover") return Response.json({});
    if (path === "logout") return new Response(null, { status: 204 });
    if (path === "user") return Response.json(user);
    if (
      path === "verify" &&
      JSON.parse(String(init.body)).token_hash === "expired".repeat(4)
    )
      return Response.json(
        { msg: "Expired", code: "otp_expired" },
        { status: 403 },
      );
    if (path === "token" || path === "verify") return Response.json(session);
    throw new Error("Unexpected request");
  });
  return requests;
}
const password = crypto.randomUUID(),
  fields = { password, confirm: password };
test("same browser reset uses a verifier and never persists a recovery session", async () => {
  const requests = fixture();
  await passwordAction("forgot", { email: "test@example.org" }, "test");
  expect(jar.has("kh-recovery-code-verifier")).toBe(true);
  await passwordAction(
    "resetPassword",
    { ...fields, code: crypto.randomUUID() },
    "test",
  );
  expect(requests).toEqual([
    "POST recover",
    "POST token",
    "PUT user",
    "POST logout",
  ]);
  expect(jar.has("kh-recovery")).toBe(false);
});
test("expired or missing proofs and mismatched passwords cannot update a user", async () => {
  const requests = fixture();
  for (const value of [
    fields,
    { ...fields, tokenHash: "expired".repeat(4) },
    { ...fields, confirm: crypto.randomUUID(), code: crypto.randomUUID() },
  ]) {
    await expect(
      passwordAction("resetPassword", value, "test"),
    ).rejects.toThrow();
  }
  expect(requests).toEqual(["POST verify"]);
});
test("recovery email token works independently of sign-in", async () => {
  const requests = fixture();
  await passwordAction(
    "resetPassword",
    { ...fields, tokenHash: crypto.randomUUID() },
    "test",
  );
  expect(requests).toEqual(["POST verify", "PUT user", "POST logout"]);
});
test("settings requires a signed-in user and the current password", async () => {
  const requests = fixture();
  await expect(
    passwordAction("changePassword", fields, "test"),
  ).rejects.toThrow();
  const { supabase } = await import("../src/lib/auth");
  const client = await supabase();
  await client.auth.signInWithPassword({
    email: "test@example.org",
    password: crypto.randomUUID(),
  });
  await expect(
    passwordAction("changePassword", fields, "test"),
  ).rejects.toThrow();
  expect(requests).not.toContain("PUT user");
  await passwordAction(
    "changePassword",
    { ...fields, current: crypto.randomUUID() },
    "test",
  );
  expect(requests).toContain("PUT user");
});

test.each([
  ["email_address_not_authorized", 403, "email service"],
  ["over_email_send_rate_limit", 429, "Too many"],
  ["signup_disabled", 403, "disabled"],
  ["weak_password", 422, "stronger"],
  ["unexpected_failure", 503, "sign-up logs"],
  ["user_already_exists", 200, ""],
] as const)(
  "handles signup code %s without exposing provider details",
  async (code, status, message) => {
    fixture();
    vi.stubGlobal("fetch", async () =>
      Response.json(
        { code, msg: "private provider detail", error_code: code },
        { status: 400, headers: { "x-supabase-api-version": "2024-01-01" } },
      ),
    );
    const { auth } = await import("../src/lib/auth");
    const result = auth(
      "register",
      { email: "fixture@example.org", password: crypto.randomUUID() },
      "test",
    );
    if (status === 200)
      await expect(result).resolves.toEqual({ confirm: true });
    else
      await expect(result).rejects.toMatchObject({
        status,
        message: expect.stringContaining(message),
      });
  },
);
