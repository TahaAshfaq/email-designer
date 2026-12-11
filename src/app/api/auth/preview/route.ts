import { NextResponse } from "next/server";
import { SESSION_COOKIE, cookieOptions, googleConfigured, signSession } from "@/lib/auth/session";

/**
 * Preview sign-in for testing the onboarding before Google is set up. Refused once Google
 * sign-in is configured, so it can't be used to skip real sign-in.
 */
export async function POST(req: Request) {
  if (googleConfigured()) return NextResponse.json({ error: "Use Google to sign in." }, { status: 403 });
  const origin = new URL(req.url).origin;
  const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, cookieOptions(origin.startsWith("https")));
  return res;
}
