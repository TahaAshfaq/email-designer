import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { bearerToken } from "@/lib/auth/supabase/provider";
import { createRequestSupabase, type RequestSupabase } from "@/lib/auth/supabase/server";
import { DbError, DbMissingError, ProjectLimitError } from "./errors";

/**
 * A database client acting as the caller: their session cookies or Bearer JWT go with every
 * query, so row-level security decides what they can see. Null when Supabase isn't configured
 * (preview mode), where the browser keeps using localStorage.
 */
export function dbFor(req: Request): RequestSupabase | null {
  return createRequestSupabase(req, { accessToken: bearerToken(req) });
}

export const NO_DATABASE = { error: "Saving to your account isn't available right now.", available: false } as const;

/**
 * Runs a protected route's database work and turns failures into responses: no Supabase or
 * missing tables → 503 `{available:false}` (the browser falls back to localStorage), the project
 * limit → 409, anything else → 503 "try again". Call after `requireUser`.
 */
export async function withDb(
  req: Request,
  fn: (db: SupabaseClient) => Promise<NextResponse>,
  opts: { onMissing?: () => NextResponse } = {},
): Promise<NextResponse> {
  const ctx = dbFor(req);
  if (!ctx) return NextResponse.json(NO_DATABASE, { status: 503 });
  const path = new URL(req.url).pathname;
  try {
    return ctx.applyTo(await fn(ctx.supabase));
  } catch (err) {
    if (err instanceof DbMissingError) {
      console.warn(`[db] unavailable: ${req.method} ${path}`);
      return ctx.applyTo(opts.onMissing?.() ?? NextResponse.json(NO_DATABASE, { status: 503 }));
    }
    if (err instanceof ProjectLimitError) {
      return ctx.applyTo(NextResponse.json({ error: "You've reached 100 projects. Delete one to make room." }, { status: 409 }));
    }
    console.warn(`[db] error: ${req.method} ${path} ${err instanceof DbError ? err.message : "unexpected"}`);
    if (!(err instanceof DbError)) console.error(err);
    return ctx.applyTo(NextResponse.json({ error: "Couldn't reach your account. Please try again." }, { status: 503 }));
  }
}
