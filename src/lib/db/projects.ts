import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { DEFAULT_BRAND, normalizeDoc } from "@/lib/email/defaults";
import type { EmailDoc } from "@/lib/email/schema";
import { check, type PgError } from "./errors";

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
}
export interface Project extends ProjectSummary {
  doc: unknown;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Project ids are UUIDs; anything else can't exist, so treat it as not found. */
export const isProjectId = (id: string) => UUID.test(id);

/** What the browser may send for a project (POST /api/projects, PUT /api/projects/[id]). */
export const ProjectInput = z.object({
  name: z.string().trim().max(200).default(""),
  doc: z.record(z.string(), z.unknown()),
});

/**
 * Cleans an email before it's stored: same normaliser the editor uses, so unknown fields are
 * dropped and missing ones filled. Docs from the editor are already normal, so this keeps them.
 */
export const cleanDoc = (raw: unknown): EmailDoc => normalizeDoc(raw, DEFAULT_BRAND);

type Row = { id: string; name: string; updated_at: string; doc?: unknown };
const summary = (r: Row): ProjectSummary => ({ id: r.id, name: r.name, updatedAt: r.updated_at });

/** The caller's projects, newest first, without their emails (the list stays light). */
export async function listProjects(db: SupabaseClient): Promise<ProjectSummary[]> {
  const { data, error } = await db.from("projects").select("id, name, updated_at").order("updated_at", { ascending: false }).limit(100);
  check(error as PgError | null);
  return ((data ?? []) as Row[]).map(summary);
}

/** One project, or null if it doesn't exist or isn't the caller's (row-level security makes them the same). */
export async function getProject(db: SupabaseClient, id: string): Promise<Project | null> {
  if (!isProjectId(id)) return null;
  const { data, error } = await db.from("projects").select("id, name, updated_at, doc").eq("id", id).maybeSingle();
  check(error as PgError | null);
  return data ? { ...summary(data as Row), doc: (data as Row).doc } : null;
}

/** Creates a project; throws ProjectLimitError at 100 (D-027). */
export async function createProject(db: SupabaseClient, userId: string, name: string, doc: EmailDoc): Promise<ProjectSummary> {
  const { data, error } = await db.from("projects").insert({ user_id: userId, name, doc }).select("id, name, updated_at").single();
  check(error as PgError | null);
  return summary(data as Row);
}

/** Saves name and email; null if not found. Last save wins (D-023). */
export async function saveProject(db: SupabaseClient, id: string, name: string, doc: EmailDoc): Promise<ProjectSummary | null> {
  if (!isProjectId(id)) return null;
  const { data, error } = await db.from("projects").update({ name, doc }).eq("id", id).select("id, name, updated_at").maybeSingle();
  check(error as PgError | null);
  return data ? summary(data as Row) : null;
}

/** Deletes a project; false if not found. */
export async function deleteProject(db: SupabaseClient, id: string): Promise<boolean> {
  if (!isProjectId(id)) return false;
  const { data, error } = await db.from("projects").delete().eq("id", id).select("id");
  check(error as PgError | null);
  return ((data ?? []) as unknown[]).length > 0;
}
