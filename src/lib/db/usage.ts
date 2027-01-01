import "server-only";
import { NextResponse } from "next/server";
import { dbFor } from "./client";
import { DbMissingError, check, type PgError } from "./errors";

export interface AiRun {
  allowed: boolean;
  runs: number;
  cap: number;
}

/** Midnight UTC after `now`: when the daily count starts again. */
export function nextUtcMidnight(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
}

/**
 * Daily cap on AI runs (D-021). Call after `requireUser` and input validation, just before the
 * Anthropic call. Returns a response to send instead (429 at the cap, 503 on a database error),
 * or null to go ahead:
 * - preview mode (no Supabase): no cap, as before FR-002;
 * - usage table missing (migrations not applied yet): allowed, with a warning;
 * - any other database error: 503, so an outage can't switch the cap off.
 */
export async function aiCapGate(req: Request): Promise<NextResponse | null> {
  const ctx = dbFor(req);
  if (!ctx) return null;
  try {
    const { data, error } = await ctx.supabase.rpc("consume_ai_run");
    check(error as PgError | null);
    const run = (Array.isArray(data) ? data[0] : data) as AiRun | undefined;
    if (!run) throw new Error("consume_ai_run returned nothing");
    if (run.allowed) return null;
    console.warn(`[cap] 429 ${req.method} ${new URL(req.url).pathname}`);
    return ctx.applyTo(
      NextResponse.json(
        {
          error: `You've used today's ${run.cap} AI runs. More tomorrow (midnight UTC).`,
          runs: run.runs,
          cap: run.cap,
          resetsAt: nextUtcMidnight(),
        },
        { status: 429 },
      ),
    );
  } catch (err) {
    if (err instanceof DbMissingError) {
      console.warn("[cap] usage table missing: AI run allowed without a cap");
      return null;
    }
    console.warn(`[cap] database error: ${err instanceof Error ? err.message : "unexpected"}`);
    return ctx.applyTo(NextResponse.json({ error: "Couldn't check your daily AI runs. Please try again." }, { status: 503 }));
  }
}
