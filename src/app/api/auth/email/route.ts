import { NextResponse } from "next/server";
import { z } from "zod";
import { safeNextPath } from "@/lib/auth/redirect";
import { createRequestSupabase } from "@/lib/auth/supabase/server";

// Trimmed and lower-cased before validating, so a pasted " Name@Site.com " still works.
const Body = z.object({ email: z.string().trim().toLowerCase().pipe(z.email().max(254)), next: z.string().optional() });

/**
 * Email sign-in (D-005): Supabase emails a one-time link that comes back through
 * /api/auth/callback. Supabase also limits how many emails it sends; its 429 is passed on.
 */
export async function POST(req: Request) {
  const sb = createRequestSupabase(req);
  if (!sb) return NextResponse.json({ error: "Email sign-in isn't set up on this server yet." }, { status: 503 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const origin = new URL(req.url).origin;
  const next = safeNextPath(parsed.data.next);
  try {
    const { error } = await sb.supabase.auth.signInWithOtp({
      email: parsed.data.email,
      options: { emailRedirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      const tooMany = error.status === 429 || error.code === "over_email_send_rate_limit";
      return tooMany
        ? NextResponse.json({ error: "Too many sign-in emails. Wait a minute and try again." }, { status: 429 })
        : NextResponse.json({ error: "We couldn't send the email. Please try again." }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "We couldn't send the email. Please try again." }, { status: 502 });
  }
  // applyTo keeps the PKCE code-verifier cookie: the link must be opened in this same browser.
  return sb.applyTo(NextResponse.json({ ok: true }));
}
