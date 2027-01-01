/**
 * Browser side of the account (FR-002 spec §5): load it, copy this browser's data into an empty
 * account once, keep the local cache in step, and save projects and the brand in the background.
 * The browser never talks to Supabase directly; only to our /api/account and /api/projects routes.
 */
import type { Brand, EmailDoc } from "@/lib/email/schema";
import { normalizeBrand } from "@/lib/email/defaults";
import { LS_BRAND, LS_DOC, LS_NAME, LS_PROFILE, LS_PROJECT, LS_UNSAVED, type LocalData, type LocalProfile, readLocal, readText, write, writeJson } from "./local";

export interface AccountProfile {
  kind: "company" | "individual" | null;
  companyName: string | null;
  website: string | null;
  onboarded: boolean;
  importedAt: string | null;
}

export type Account =
  | { available: false }
  | { available: true; profile: AccountProfile | null; brand: Brand | null; latestProjectId: string | null; usage: { runs: number; cap: number } };

export interface ProjectSummary { id: string; name: string; updatedAt: string }
export interface Project extends ProjectSummary { doc: EmailDoc }

/** The database refuses an email this large (512 kB check in 0001); stay safely under it. */
export const MAX_DOC_BYTES = 500_000;

const JSON_HEADERS = { "content-type": "application/json" };

/** GET /api/account. Anything but a good answer (preview mode, outage, signed out) → unavailable. */
export async function loadAccount(): Promise<Account> {
  try {
    const res = await fetch("/api/account", { cache: "no-store" });
    if (!res.ok) return { available: false };
    const a = await res.json();
    if (a?.available !== true) return { available: false };
    return {
      available: true,
      profile: a.profile ?? null,
      brand: a.brand ? normalizeBrand(a.brand) : null,
      latestProjectId: a.latestProjectId ?? null,
      usage: a.usage ?? { runs: 0, cap: 15 },
    };
  } catch {
    return { available: false };
  }
}

export const isEmptyAccount = (a: Account) => a.available && !a.profile && !a.brand && !a.latestProjectId;

export interface ImportBody {
  profile: Omit<LocalProfile, "user"> | null;
  brand: Record<string, unknown> | null;
  project: { name: string; doc: Record<string, unknown> } | null;
}

/**
 * A user id from a sign-in that existed before Supabase: the preview sign-in ("preview") or the old
 * custom Google flow ("google:<sub>"). Supabase ids are UUIDs, so these can't be a current account.
 */
export const isLegacyUserId = (id: unknown): boolean => id === "preview" || (typeof id === "string" && id.startsWith("google:"));

/**
 * What to copy into the account, or null for nothing (D-020, D-026). Only an empty account gets
 * anything (the database checks that again). The profile goes when it belongs to the signed-in user,
 * or when it's a finished onboarding left by an old sign-in (D-024, D-038): its answers are copied,
 * the old id is not. A profile of another Supabase account is left behind. Brand and email go as they are.
 */
export function importPlan(account: Account, local: LocalData, sub: string): ImportBody | null {
  if (!isEmptyAccount(account)) return null;
  const p = local.profile;
  const mine = p && (p.user === sub || (isLegacyUserId(p.user) && p.onboarded === true)) ? p : null;
  const body: ImportBody = {
    profile: mine ? { kind: mine.kind, companyName: mine.companyName, website: mine.website, onboarded: mine.onboarded === true } : null,
    brand: local.brand,
    project: local.doc ? { name: local.name, doc: local.doc } : null,
  };
  return body.profile || body.brand || body.project ? body : null;
}

export async function importLocal(body: ImportBody): Promise<{ imported: boolean; projectId: string | null }> {
  try {
    const res = await fetch("/api/account/import", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) });
    if (!res.ok) return { imported: false, projectId: null };
    const r = await res.json();
    return { imported: r.imported === true, projectId: r.projectId ?? null };
  } catch {
    return { imported: false, projectId: null };
  }
}

export async function putProfile(p: Omit<LocalProfile, "user">): Promise<boolean> {
  return send("/api/account/profile", "PUT", { kind: p.kind, companyName: p.companyName, website: p.website, onboarded: p.onboarded });
}
export async function putBrand(brand: Brand, keepalive = false): Promise<boolean> {
  return send("/api/account/brand", "PUT", { brand }, keepalive);
}

async function send(url: string, method: string, body: unknown, keepalive = false): Promise<boolean> {
  try {
    const res = await fetch(url, { method, headers: JSON_HEADERS, body: JSON.stringify(body), keepalive });
    return res.ok;
  } catch {
    return false;
  }
}

export interface Synced {
  account: Account;
  /** True when this browser's data was just copied in: show the toast (O-2). */
  imported: boolean;
  importedProjectId: string | null;
  /** Onboarded according to the account, or to this browser when the account is unavailable. */
  onboarded: boolean;
}

/**
 * Load → import if empty → reload, then make the database the source of truth: its profile and
 * brand are written into the local cache. If this browser finished onboarding but the account
 * never heard about it (a save that didn't land), the profile is sent again. Pass `local` when the
 * page may change the cache before this runs (the editor clears the email when starting a new one).
 */
export async function syncAccount(sub: string, opts: { preview?: boolean; local?: LocalData } = {}): Promise<Synced> {
  const local = opts.local ?? readLocal();
  const localOnboarded = !!local.profile?.onboarded && local.profile.user === sub;
  if (opts.preview) return { account: { available: false }, imported: false, importedProjectId: null, onboarded: localOnboarded };

  let account = await loadAccount();
  if (!account.available) return { account, imported: false, importedProjectId: null, onboarded: localOnboarded };

  let imported = false;
  let importedProjectId: string | null = null;
  const plan = importPlan(account, local, sub);
  if (plan) {
    const r = await importLocal(plan);
    imported = r.imported;
    importedProjectId = r.projectId;
    if (imported) account = await loadAccount();
    if (!account.available) return { account, imported, importedProjectId, onboarded: localOnboarded };
  }

  let onboarded = !!account.profile?.onboarded;
  if (!onboarded && localOnboarded && local.profile) {
    const { user: _user, ...p } = local.profile;
    void _user;
    if (await putProfile(p)) {
      onboarded = true;
      account = { ...account, profile: { ...p, importedAt: account.profile?.importedAt ?? null } };
    }
  }

  // The database wins: cache its profile and brand in this browser.
  if (account.profile) {
    const { importedAt: _i, ...p } = account.profile;
    void _i;
    writeJson(LS_PROFILE, { user: sub, ...p } satisfies LocalProfile);
  }
  if (account.brand) writeJson(LS_BRAND, account.brand);
  return { account, imported, importedProjectId, onboarded };
}

// ---------- projects ----------

export async function getProject(id: string): Promise<Project | null | "error"> {
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (res.status === 404) return null;
    if (!res.ok) return "error";
    return (await res.json()).project as Project;
  } catch {
    return "error";
  }
}

export type CreateResult = { ok: true; project: ProjectSummary } | { ok: false; limit: boolean; error: string | null };

export async function createProject(name: string, doc: EmailDoc): Promise<CreateResult> {
  try {
    const res = await fetch("/api/projects", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ name, doc }) });
    const r = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, project: r.project };
    return { ok: false, limit: res.status === 409, error: r.error ?? null };
  } catch {
    return { ok: false, limit: false, error: null };
  }
}

export async function saveProject(id: string, name: string, doc: EmailDoc, keepalive = false): Promise<boolean> {
  return send(`/api/projects/${encodeURIComponent(id)}`, "PUT", { name, doc }, keepalive);
}

/** GET /api/projects: the caller's projects, newest first, without their emails. */
export async function listProjects(): Promise<ProjectSummary[] | "error"> {
  try {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (!res.ok) return "error";
    const r = await res.json();
    return Array.isArray(r?.projects) ? (r.projects as ProjectSummary[]) : "error";
  } catch {
    return "error";
  }
}

/**
 * DELETE /api/projects/[id]. A 404 counts as done (already gone). If this browser's cached email is
 * that project, the cache goes too, so the editor doesn't show it again or save it back as new.
 */
export async function deleteProject(id: string): Promise<boolean> {
  let ok = false;
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
    ok = res.ok || res.status === 404;
  } catch {
    return false;
  }
  if (ok && readText(LS_PROJECT) === id) {
    for (const k of [LS_PROJECT, LS_DOC, LS_NAME, LS_UNSAVED]) write(k, null);
  }
  return ok;
}

/** "edited just now", "edited 5 min ago", "edited 3 h ago", "edited 2 days ago", then a date. */
export function editedAgo(iso: string, now = Date.now()): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const min = Math.floor(Math.max(0, now - t) / 60_000);
  if (min < 1) return "edited just now";
  if (min < 60) return `edited ${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `edited ${h} h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `edited ${d} day${d === 1 ? "" : "s"} ago`;
  return `edited ${new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`;
}

export const docBytes = (doc: unknown) => new Blob([JSON.stringify(doc)]).size;

// ---------- autosave ----------

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "failing";

export interface SaverOptions<T> {
  /** Resolves true once the server has it. */
  save: (value: T, opts: { keepalive: boolean }) => Promise<boolean>;
  /** Quiet time after the last change before saving (about 2 s, spec §5). */
  delay?: number;
  /** Consecutive failures before the status turns "failing" ("Not saved yet"). */
  failAfter?: number;
  maxBackoff?: number;
  onStatus?: (s: SaveStatus) => void;
}

/**
 * Debounced background save: only the newest value is sent, one request at a time. A failed
 * save is retried with backoff (2 s, 4 s, 8 s … up to 30 s) unless a newer value replaces it;
 * editing is never blocked.
 */
export function createSaver<T>({ save, delay = 2000, failAfter = 3, maxBackoff = 30_000, onStatus }: SaverOptions<T>) {
  let pending: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inflight: Promise<void> | null = null;
  let failures = 0;
  let status: SaveStatus = "idle";
  const set = (s: SaveStatus) => { if (s !== status) { status = s; onStatus?.(s); } };
  const arm = (ms: number) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; void run(false); }, ms);
  };

  async function run(keepalive: boolean): Promise<void> {
    while (inflight) await inflight;
    // A newer change re-armed the timer: let it run, unless this is a flush.
    if (timer) {
      if (!keepalive) return;
      clearTimeout(timer);
      timer = null;
    }
    if (!pending) return;
    const { value } = pending;
    pending = null;
    set("saving");
    inflight = (async () => {
      const ok = await save(value, { keepalive }).catch(() => false);
      if (ok) {
        failures = 0;
        set(pending ? "pending" : "saved");
      } else {
        failures++;
        pending ??= { value }; // a newer value, if any, wins
        set(failures >= failAfter ? "failing" : "pending");
      }
    })();
    await inflight;
    inflight = null;
    if (pending && !timer && !keepalive) arm(failures ? Math.min(delay * 2 ** (failures - 1), maxBackoff) : delay);
  }

  return {
    schedule(value: T) {
      pending = { value };
      if (status !== "failing") set("pending");
      arm(delay);
    },
    /** Save now (e.g. on pagehide, with keepalive so the request outlives the page). */
    flush(keepalive = false): Promise<void> {
      if (timer) { clearTimeout(timer); timer = null; }
      return run(keepalive);
    },
    cancel() {
      if (timer) { clearTimeout(timer); timer = null; }
      pending = null;
      failures = 0;
      set("idle");
    },
    get status() { return status; },
    get hasPending() { return pending !== null; },
  };
}
export type Saver<T> = ReturnType<typeof createSaver<T>>;
