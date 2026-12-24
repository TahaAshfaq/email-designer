import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

/**
 * Keeps the Supabase session fresh on each request (used by src/proxy.ts). If the access token is
 * expired or about to expire, `getClaims()` refreshes it; the new cookies are written both onto the
 * request (so the page or route handler behind this sees them) and onto the response (so the
 * browser keeps them). Without Supabase env vars this does nothing.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const env = supabaseEnv();
  if (!env) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies, headers) => {
        for (const { name, value } of cookies) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(headers)) response.headers.set(k, v);
      },
    },
  });

  // Must run before anything else uses the session; its result isn't needed here.
  await supabase.auth.getClaims();
  return response;
}
