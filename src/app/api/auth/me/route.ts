import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/provider";
import { supabaseConfigured } from "@/lib/auth/supabase/env";

/**
 * Who is signed in (or null), and whether real sign-in (Supabase, or the old Google flow) is set
 * up on this server. The response shape is unchanged from before Supabase: `user.sub` is the id.
 * `emailSignIn` (added in A5) says whether the email-link form should be shown.
 */
export async function GET(req: Request) {
  const provider = getAuthProvider();
  const u = await provider.getUser(req);
  const user = u ? { sub: u.id, email: u.email, name: u.name, picture: u.picture, ...(u.preview ? { preview: true } : {}) } : null;
  return NextResponse.json({ user, googleConfigured: provider.configured, emailSignIn: supabaseConfigured() }, { headers: { "cache-control": "no-store" } });
}
