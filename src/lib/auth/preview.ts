import "server-only";
import type { NextResponse } from "next/server";
import { SESSION_COOKIE, googleConfigured, readSession } from "./session";
import type { AuthProvider, AuthUser } from "./types";

/** Reads one cookie from a request's Cookie header. */
export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim() || undefined;
  }
  return undefined;
}

/**
 * The provider used while Supabase isn't configured: the existing HMAC-signed `emolu_session`
 * cookie (preview sign-in, or the old custom Google flow). Wraps `session.ts` without changing it.
 * To be removed with the preview sign-in once the MVP is done (D-006).
 */
export const previewProvider: AuthProvider = {
  async getUser(req: Request): Promise<AuthUser | null> {
    const s = await readSession(readCookie(req, SESSION_COOKIE));
    if (!s) return null;
    return { id: s.sub, email: s.email, name: s.name, picture: s.picture, ...(s.preview ? { preview: true } : {}) };
  },
  async signOut(_req: Request, res: NextResponse): Promise<void> {
    res.cookies.delete(SESSION_COOKIE);
  },
  get configured() {
    return googleConfigured();
  },
};
