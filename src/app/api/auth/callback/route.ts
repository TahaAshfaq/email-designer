import { NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { createRequestSupabase } from "@/lib/auth/supabase/server";

/**
 * Supabase sends the user back here after Google (or a magic link): swap the one-time code for a
 * session, set the session cookies, and go on to `next` (same-site paths only).
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const fail = (why: string) => NextResponse.redirect(`${origin}/signup?error=${why}`);

  const sb = createRequestSupabase(req);
  if (!sb) return fail("google-not-configured");
  if (url.searchParams.get("error")) return fail("cancelled");
  const code = url.searchParams.get("code");
  if (!code) return fail("state");

  try {
    const { error } = await sb.supabase.auth.exchangeCodeForSession(code);
    if (error) return fail("state");
  } catch {
    return fail("network");
  }
  return sb.applyTo(NextResponse.redirect(`${origin}${safeNextPath(url.searchParams.get("next"))}`));
}
