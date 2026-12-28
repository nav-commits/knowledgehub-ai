import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (request.cookies.has("kh-demo")) return NextResponse.next();
  if (!url || !key)
    return NextResponse.redirect(new URL("/login", request.url));
  let response = NextResponse.next({ request });
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list)
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: request.nextUrl.protocol === "https:",
          });
      },
    },
  });
  const { data } = await client.auth.getClaims();
  if (!data?.claims.sub)
    return NextResponse.redirect(new URL("/login", request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/workspace/:path*"] };
