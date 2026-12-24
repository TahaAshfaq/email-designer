import type { NextResponse } from "next/server";

/** Who is calling, whatever sign-in method produced the session. */
export interface AuthUser {
  /** Stable user id: the Supabase UUID, or the old session's `sub`. */
  id: string;
  email: string | null;
  name: string | null;
  picture: string | null;
  /** True for the preview sign-in (only possible while real auth isn't configured). */
  preview?: boolean;
}

/** One way of knowing who is signed in. Supabase when configured, else the preview/cookie provider. */
export interface AuthProvider {
  /** The signed-in user for this request, or null. Never throws for a bad or missing session. */
  getUser(req: Request): Promise<AuthUser | null>;
  /** Ends the session: clears whatever cookies this provider set on `res`. */
  signOut(req: Request, res: NextResponse): Promise<void>;
  /** True when real sign-in is set up on this server (Google/Supabase), false for preview-only. */
  configured: boolean;
}
