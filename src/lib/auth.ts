import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { db, count } from "./db";
import { Problem, origin, local } from "./config";
export const hash = (s: string | Uint8Array) =>
  createHash("sha256").update(s).digest("hex");
export async function supabase(recovery = false) {
  const jar = await cookies();
  if (local)
    throw new Problem("Configure hosted Supabase to use email sign-in.");
  return createServerClient(
    z.url().parse(process.env.NEXT_PUBLIC_SUPABASE_URL),
    z.string().min(10).parse(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    {
      // Keep the reset verifier separate from sign-in. Never save a recovery session.
      cookieOptions: recovery ? { name: "kh-recovery" } : undefined,
      cookies: {
        getAll: () =>
          jar
            .getAll()
            .filter(
              ({ name }) =>
                !recovery || name.startsWith("kh-recovery-code-verifier"),
            ),
        setAll: (list) => {
          for (const { name, value, options } of list) {
            if (recovery && !name.startsWith("kh-recovery-code-verifier"))
              continue;
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              secure: origin.startsWith("https"),
              sameSite: "lax",
            });
          }
        },
      },
    },
  );
}
export type User = { id: string; email: string; demo: boolean };
export async function identity(): Promise<User> {
  const token = (await cookies()).get("kh-demo")?.value;
  if (token) {
    const [session] = await db("")<{ id: string }>(
      "select id from sessions where digest=$1 and expires>now()",
      [hash(token)],
    );
    if (session) return { ...session, email: "Demo visitor", demo: true };
  } else if (!local) {
    const {
      data: { user },
    } = await (await supabase()).auth.getUser();
    if (user?.email_confirmed_at)
      return { id: user.id, email: user.email || "", demo: false };
  }
  throw new Problem("Session ended. Sign in again.", 401);
}
export async function auth(op: string, input: unknown, ip: string) {
  const jar = await cookies();
  if (op === "logout") {
    const token = jar.get("kh-demo")?.value;
    if (token)
      await db("")("update sessions set expires=now() where digest=$1", [
        hash(token),
      ]);
    if (!token && !local) {
      const { error } = await (
        await supabase()
      ).auth.signOut({ scope: "local" });
      if (error) throw new Problem("Sign out failed. Please retry.", 503);
    }
    jar.delete("kh-demo");
    return {};
  }
  if (op === "demo" && jar.has("kh-demo")) {
    try {
      await identity();
      return {};
    } catch (e) {
      if (!(e instanceof Problem && e.status === 401)) throw e;
    }
  }
  // A busy public demo must never consume the allowance for password sign-in.
  await count("ip:" + op + ":" + hash(ip), 12, 3600);
  if (op === "demo") {
    await count("demos", 100);
    const token = randomBytes(32).toString("hex");
    await db("")("select cleanup()");
    const [session] = await db("")<{ id: string }>(
      "insert into sessions(digest) values($1) returning id",
      [hash(token)],
    );
    await (await import("./documents")).seed(session.id);
    jar.set("kh-demo", token, {
      httpOnly: true,
      secure: origin.startsWith("https"),
      sameSite: "lax",
      maxAge: 7200,
      path: "/",
    });
    return {};
  }
  const creds = z
    .object({ email: z.email().max(254), password: z.string().min(8).max(128) })
    .parse(input);
  const client = await supabase();
  if (op === "register") await count("registrations", 25);
  const { data, error } =
    op === "register"
      ? await client.auth.signUp({
          ...creds,
          options: { emailRedirectTo: origin + "/auth/confirm" },
        })
      : await client.auth.signInWithPassword(creds);
  if (error && op === "register") {
    switch (error.code) {
      case "user_already_exists":
      case "email_exists":
        return { confirm: true };
      case "email_address_not_authorized":
        throw new Problem(
          "The email service cannot send confirmation links to this address. Ask the administrator to configure email delivery.",
          403,
        );
      case "signup_disabled":
      case "email_provider_disabled":
        throw new Problem(
          "Email registration is disabled. Contact the administrator.",
          403,
        );
      case "weak_password":
        throw new Problem(
          "Choose a stronger password with a mix of letters, numbers and symbols.",
          422,
        );
      case "email_address_invalid":
        throw new Problem("Check your email address and try again.", 422);
      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
        throw new Problem(
          "Too many sign-up or email requests. Wait before trying again.",
          429,
        );
    }
    if (error.status === 429)
      throw new Problem("Too many requests. Please try again later.", 429);
    throw new Problem(
      "Registration is unavailable. Ask the administrator to check the sign-up logs.",
      503,
    );
  }
  if (error)
    throw new Problem(
      "Authentication failed. Check your details and email confirmation.",
    );
  jar.delete("kh-demo");
  return { confirm: !data.session };
}
