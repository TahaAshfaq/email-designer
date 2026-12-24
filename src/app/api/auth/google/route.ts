import { NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { STATE_COOKIE, googleConfigured, randomToken } from "@/lib/auth/session";
import { createRequestSupabase } from "@/lib/auth/supabase/server";

/** Start "Continue with Google": redirect to Google's consent screen (via Supabase when configured). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;

  const sb = createRequestSupabase(req);
  if (sb) {
    const next = safeNextPath(url.searchParams.get("next"));
    try {
      const { data, error } = await sb.supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(next)}`,
          skipBrowserRedirect: true,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error || !data?.url) return NextResponse.redirect(`${origin}/signup?error=network`);
      // applyTo carries the PKCE code-verifier cookie that the callback needs.
      return sb.applyTo(NextResponse.redirect(data.url));
    } catch {
      return NextResponse.redirect(`${origin}/signup?error=network`);
    }
  }

  // Without Supabase: the original custom Google flow, unchanged.
  if (!googleConfigured()) return NextResponse.redirect(`${origin}/signup?error=google-not-configured`);
  const state = randomToken();
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${origin}/api/auth/callback/google`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  res.cookies.set(STATE_COOKIE, state, { httpOnly: true, secure: origin.startsWith("https"), sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
