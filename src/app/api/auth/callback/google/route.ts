import { NextResponse } from "next/server";
import { SESSION_COOKIE, STATE_COOKIE, cookieOptions, googleConfigured, signSession } from "@/lib/auth/session";

/** Google sends the user back here: check state, swap the code for tokens, read the profile, sign in. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const fail = (why: string) => NextResponse.redirect(`${origin}/signup?error=${why}`);
  if (!googleConfigured()) return fail("google-not-configured");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = req.headers.get("cookie")?.match(new RegExp(`${STATE_COOKIE}=([^;]+)`))?.[1];
  if (url.searchParams.get("error")) return fail("cancelled");
  if (!code || !state || !expected || state !== expected) return fail("state");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${origin}/api/auth/callback/google`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail("token");
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${access_token}` } });
    if (!infoRes.ok) return fail("profile");
    const info = (await infoRes.json()) as { sub: string; email?: string; name?: string; picture?: string; email_verified?: boolean };
    const token = await signSession({ sub: `google:${info.sub}`, email: info.email ?? null, name: info.name ?? null, picture: info.picture ?? null });
    const res = NextResponse.redirect(`${origin}/onboarding`);
    res.cookies.set(SESSION_COOKIE, token, cookieOptions(origin.startsWith("https")));
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch {
    return fail("network");
  }
}
