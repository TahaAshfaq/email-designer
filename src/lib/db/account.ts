import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { normalizeBrand } from "@/lib/email/defaults";
import type { Brand, EmailDoc } from "@/lib/email/schema";
import { check, type PgError } from "./errors";

/** Mirrors the constant in consume_ai_run() (supabase/migrations/0002_ai_usage.sql, D-021). */
export const AI_DAILY_CAP = 15;

/** Today's date in UTC, as the cap counts it. */
export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

export interface AccountProfile {
  kind: "company" | "individual" | null;
  companyName: string | null;
  website: string | null;
  onboarded: boolean;
  importedAt: string | null;
}

export interface Account {
  profile: AccountProfile | null;
  brand: Brand | null;
  latestProjectId: string | null;
  usage: { runs: number; cap: number };
}

/** What the browser may send for a profile (PUT /api/account/profile). */
export const ProfileInput = z.object({
  kind: z.enum(["company", "individual"]).nullable(),
  companyName: z.string().trim().max(200).nullable(),
  website: z.string().trim().max(500).nullable(),
  onboarded: z.boolean(),
});
export type ProfileInput = z.infer<typeof ProfileInput>;

type ProfileRow = { kind: string | null; company_name: string | null; website: string | null; onboarded: boolean; imported_at: string | null };

const toProfile = (r: ProfileRow): AccountProfile => ({
  kind: r.kind === "company" || r.kind === "individual" ? r.kind : null,
  companyName: r.company_name,
  website: r.website,
  onboarded: r.onboarded,
  importedAt: r.imported_at,
});

/** Everything the editor needs on load. Row-level security limits every query to the caller. */
export async function getAccount(db: SupabaseClient, userId: string): Promise<Account> {
  const [profile, brand, latest, usage] = await Promise.all([
    db.from("profiles").select("kind, company_name, website, onboarded, imported_at").eq("user_id", userId).maybeSingle(),
    db.from("brands").select("data").eq("user_id", userId).maybeSingle(),
    db.from("projects").select("id").eq("user_id", userId).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("ai_usage").select("runs").eq("user_id", userId).eq("day", utcDay()).maybeSingle(),
  ]);
  for (const r of [profile, brand, latest, usage]) check(r.error as PgError | null);
  return {
    profile: profile.data ? toProfile(profile.data as ProfileRow) : null,
    // Rows can be written directly through Supabase's API, so never trust their shape.
    brand: brand.data ? normalizeBrand((brand.data as { data: unknown }).data) : null,
    latestProjectId: (latest.data as { id: string } | null)?.id ?? null,
    usage: { runs: (usage.data as { runs: number } | null)?.runs ?? 0, cap: AI_DAILY_CAP },
  };
}

export async function saveProfile(db: SupabaseClient, userId: string, p: ProfileInput): Promise<void> {
  const { error } = await db.from("profiles").upsert(
    { user_id: userId, kind: p.kind, company_name: p.companyName || null, website: p.website || null, onboarded: p.onboarded },
    { onConflict: "user_id" },
  );
  check(error as PgError | null);
}

export async function saveBrand(db: SupabaseClient, userId: string, brand: Brand): Promise<void> {
  const { error } = await db.from("brands").upsert({ user_id: userId, data: brand }, { onConflict: "user_id" });
  check(error as PgError | null);
}

export interface ImportInput {
  profile: ProfileInput | null;
  brand: Brand | null;
  project: { name: string; doc: EmailDoc } | null;
}

/**
 * Copies browser data into an empty account, once (D-020, D-026). The database decides
 * "empty" inside import_account(), so the browser can never overwrite an account.
 */
export async function importLocal(db: SupabaseClient, input: ImportInput): Promise<{ imported: boolean; projectId: string | null }> {
  const { data, error } = await db.rpc("import_account", {
    p_profile: input.profile,
    p_brand: input.brand,
    p_project: input.project,
  });
  // Two tabs importing at once: the second hits the profiles primary key and changes nothing.
  if ((error as PgError | null)?.code === "23505") return { imported: false, projectId: null };
  check(error as PgError | null);
  const r = (data ?? {}) as { imported?: boolean; project_id?: string | null };
  return { imported: r.imported === true, projectId: r.project_id ?? null };
}
