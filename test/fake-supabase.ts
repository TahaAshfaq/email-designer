import { vi } from "vitest";
import type { CookieOptions } from "@supabase/ssr";
import type { JwtPayload } from "@supabase/supabase-js";
import { makeFakeDb } from "./fake-db";

type Cookie = { name: string; value: string; options: CookieOptions };
type CookieMethods = {
  getAll: () => { name: string; value: string }[] | null | Promise<{ name: string; value: string }[] | null>;
  setAll?: (cookies: Cookie[], headers: Record<string, string>) => void | Promise<void>;
};

/**
 * A stand-in for `createServerClient` from @supabase/ssr. Each auth method is a vi.fn you can
 * override per test; `cookies` exposes the getAll/setAll the code under test passed in, so a fake
 * method can "refresh" or "sign in" by calling `setAll`, like the real client does.
 */
export function makeFakeSupabase() {
  const state: { cookies: CookieMethods | null; url: string | null; key: string | null; headers: Record<string, string> | null } = { cookies: null, url: null, key: null, headers: null };
  const db = makeFakeDb();
  type Res = { data: unknown; error: unknown };
  const method = (res: Res) => vi.fn<(...args: unknown[]) => Promise<Res>>(async () => res);
  const auth = {
    getClaims: method({ data: null, error: null }),
    signOut: vi.fn<(...args: unknown[]) => Promise<{ error: unknown }>>(async () => ({ error: null })),
    signInWithOAuth: method({ data: { url: null }, error: null }),
    exchangeCodeForSession: method({ data: {}, error: null }),
    signInWithOtp: method({ data: {}, error: null }),
  };
  const createServerClient = vi.fn((url: string, key: string, opts: { cookies: CookieMethods; global?: { headers?: Record<string, string> } }) => {
    state.url = url;
    state.key = key;
    state.cookies = opts.cookies;
    state.headers = opts.global?.headers ?? null;
    return { auth, from: db.from, rpc: db.rpc };
  });
  /** Simulates Supabase writing auth cookies (as on sign-in or refresh). */
  const setCookies = async (cookies: Cookie[], headers: Record<string, string> = { "cache-control": "private, no-store" }) => {
    await state.cookies?.setAll?.(cookies, headers);
  };
  return { auth, createServerClient, state, setCookies, db };
}

export const SUPABASE_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: "https://test-project.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};

export const userClaims = (over: Record<string, unknown> = {}): JwtPayload => ({
  iss: "https://test-project.supabase.co/auth/v1",
  iat: 1_700_000_000,
  exp: 4_000_000_000,
  aal: "aal1",
  session_id: "22222222-2222-2222-2222-222222222222",
  sub: "11111111-1111-1111-1111-111111111111",
  role: "authenticated",
  aud: "authenticated",
  email: "taha@example.com",
  user_metadata: { full_name: "Taha A", avatar_url: "https://lh3.example.com/a.png" },
  ...over,
});
