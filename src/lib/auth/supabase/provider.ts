import "server-only";
import type { JwtPayload } from "@supabase/supabase-js";
import type { NextResponse } from "next/server";
import { SESSION_COOKIE } from "../session";
import type { AuthProvider, AuthUser } from "../types";
import { createRequestSupabase } from "./server";

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

/**
 * Maps verified Supabase JWT claims to our user. Only signed-in, non-anonymous users count:
 * `role` must be "authenticated", which also rules out service or anon keys sent as a Bearer token.
 */
export function claimsToUser(claims: JwtPayload | null | undefined): AuthUser | null {
  if (!claims?.sub || claims.role !== "authenticated" || claims.is_anonymous) return null;
  const meta = claims.user_metadata ?? {};
  return {
    id: claims.sub,
    email: str(claims.email),
    name: str(meta.full_name) ?? str(meta.name),
    picture: str(meta.avatar_url) ?? str(meta.picture),
  };
}

/** The Bearer token from an Authorization header, if any (API clients, the MCP server later). */
export function bearerToken(req: Request): string | null {
  const m = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i);
  return m ? m[1] : null;
}

/**
 * Supabase Auth. Users come from a verified JWT (`getClaims()`, checked against the project's
 * signing keys), from the session cookies or from `Authorization: Bearer <jwt>`. Never from
 * `getSession()`, which doesn't verify.
 */
export const supabaseProvider: AuthProvider = {
  configured: true,

  async getUser(req: Request): Promise<AuthUser | null> {
    const ctx = createRequestSupabase(req);
    if (!ctx) return null;
    const token = bearerToken(req);
    try {
      const { data, error } = token ? await ctx.supabase.auth.getClaims(token) : await ctx.supabase.auth.getClaims();
      return error ? null : claimsToUser(data?.claims);
    } catch {
      return null;
    }
  },

  async signOut(req: Request, res: NextResponse): Promise<void> {
    const ctx = createRequestSupabase(req);
    if (ctx) {
      // "local": end this browser's session only, not the user's other devices.
      await ctx.supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      ctx.applyTo(res);
    }
    res.cookies.delete(SESSION_COOKIE);
  },
};
