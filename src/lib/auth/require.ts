import "server-only";
import { NextResponse } from "next/server";
import { getAuthProvider } from "./provider";
import type { AuthUser } from "./types";

/** The signed-in user (session cookie or `Authorization: Bearer <jwt>`), or null. */
export async function getUser(req: Request): Promise<AuthUser | null> {
  return getAuthProvider().getUser(req);
}

/**
 * First line of every protected route handler:
 *
 *   const user = await requireUser(req);
 *   if (user instanceof Response) return user;
 *
 * Returns 401 before any paid or outbound work happens. Preview users only count while Supabase
 * isn't configured, because the preview provider is only used then.
 */
export async function requireUser(req: Request): Promise<AuthUser | Response> {
  const user = await getUser(req);
  if (user) return user;
  // Route path only: no query string, cookies or tokens in logs.
  console.warn(`[auth] 401 ${req.method} ${new URL(req.url).pathname}`);
  return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
}
