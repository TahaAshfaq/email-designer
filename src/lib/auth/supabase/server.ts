import "server-only";
import { createServerClient, parseCookieHeader, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NextResponse } from "next/server";
import { supabaseEnv } from "./env";

type PendingCookie = { name: string; value: string; options: CookieOptions };

export interface RequestSupabase {
  supabase: SupabaseClient;
  /**
   * Writes any cookies Supabase set during this request (sign-in, refresh, sign-out) onto the
   * response actually returned, plus its no-store cache headers. Call once, just before returning.
   */
  applyTo<R extends NextResponse>(res: R): R;
}

/**
 * A Supabase client for one route-handler request. Reads cookies from the request and collects
 * the ones Supabase wants to set, so they can go on whatever response the handler returns
 * (including redirects). Never share one across requests. Returns null when Supabase isn't configured.
 */
export function createRequestSupabase(req: Request, opts: { accessToken?: string | null } = {}): RequestSupabase | null {
  const env = supabaseEnv();
  if (!env) return null;
  const pending = new Map<string, PendingCookie>();
  const headers: Record<string, string> = {};
  const supabase = createServerClient(env.url, env.key, {
    // A Bearer caller (API client) has no session cookies: send its JWT with every database
    // request so Postgres sees the same user and row-level security applies.
    ...(opts.accessToken ? { global: { headers: { Authorization: `Bearer ${opts.accessToken}` } } } : {}),
    cookies: {
      getAll: () =>
        parseCookieHeader(req.headers.get("cookie") ?? "").map(({ name, value }) => ({ name, value: value ?? "" })),
      setAll: (cookies, cacheHeaders) => {
        for (const c of cookies) pending.set(c.name, c);
        Object.assign(headers, cacheHeaders);
      },
    },
  });
  return {
    supabase,
    applyTo(res) {
      for (const { name, value, options } of pending.values()) res.cookies.set(name, value, options);
      for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
      return res;
    },
  };
}
