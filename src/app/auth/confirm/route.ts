import { cookies } from "next/headers";
import { supabase } from "@/lib/auth";
import { origin } from "@/lib/config";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const token_hash = params.get("token_hash"),
    code = params.get("code");
  if (token_hash || code) {
    const { auth } = await supabase();
    const { error } = token_hash
      ? await auth.verifyOtp({ type: "email", token_hash })
      : await auth.exchangeCodeForSession(code!);
    if (!error) {
      (await cookies()).delete("kh-demo");
      return Response.redirect(origin + "/workspace");
    }
  }
  return Response.redirect(origin + "/login?confirmation=failed");
}
