import { z } from "zod";
import { supabase, identity, hash } from "./auth";
import { origin, Problem } from "./config";
import { count } from "./db";

const password = z.string().min(8).max(128);
const fields = z
  .object({ password, confirm: password })
  .refine((v) => v.password === v.confirm);
const proof = z.union([
  z.object({ code: z.string().min(16).max(512) }),
  z.object({ tokenHash: z.string().min(16).max(512) }),
]);

export async function passwordAction(op: string, raw: unknown, ip: string) {
  await count(
    "password:" + op + ":" + hash(ip),
    op === "forgot" ? 5 : 10,
    3600,
  );
  if (op === "forgot") {
    const { email } = z
      .object({ email: z.string().trim().pipe(z.email().max(254)) })
      .parse(raw);
    const { error } = await (
      await supabase(true)
    ).auth.resetPasswordForEmail(email, {
      redirectTo: origin + "/reset-password",
    });
    if (error && (error.status === 429 || (error.status ?? 0) >= 500))
      throw new Problem(
        "Email delivery is unavailable. Wait a few minutes and try again.",
        503,
      );
    return {};
  }
  const values = fields.parse(raw);
  const recovery = op === "resetPassword";
  const client = await supabase(recovery);
  let current_password: string | undefined;
  if (recovery) {
    const input = proof.parse(raw);
    const result =
      "code" in input
        ? await client.auth.exchangeCodeForSession(input.code)
        : await client.auth.verifyOtp({
            token_hash: input.tokenHash,
            type: "recovery",
          });
    if (result.error || !result.data.session)
      throw new Problem(
        "This link expired, was already used or was opened in a different browser. Request a new link.",
      );
  } else {
    const user = await identity();
    if (user.demo)
      throw new Problem(
        "Sign in with your email to change your password.",
        403,
      );
    current_password = z.object({ current: password }).parse(raw).current;
  }
  const { error } = await client.auth.updateUser({
    password: values.password,
    current_password,
  });
  if (error)
    throw new Problem(
      recovery
        ? "Password could not be updated. Request a new link and choose a different, stronger password."
        : "Check your current password and choose a different, stronger password.",
    );
  // Supabase may already have invalidated the session after updating the password.
  const result = await client.auth.signOut({ scope: "global" });
  return { signOutFailed: !!result.error };
}
