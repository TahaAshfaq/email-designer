/**
 * This browser's copy of the account: the aed.* localStorage keys (same keys as before FR-002).
 * It is a cache written first, so the editor stays instant and keeps working when the database
 * is unavailable (FR-002 spec §1, §5).
 */

export const LS_PROFILE = "aed.profile.v1";
export const LS_BRAND = "aed.brand.v1";
export const LS_DOC = "aed.doc.v1";
export const LS_NAME = "aed.name.v1";
/** Copied section (Ctrl/⌘+C), kept so it can be pasted into another email or tab. */
export const LS_CLIP = "aed.clip.v1";
/** Id of the project the cached email belongs to; absent for an email not saved to an account yet. */
export const LS_PROJECT = "aed.project.v1";
/** Id of a project whose cached email has changes the database hasn't confirmed yet. */
export const LS_UNSAVED = "aed.unsaved.v1";

/** What onboarding learned about the user, as cached in this browser. */
export interface LocalProfile {
  user: string; // session sub
  kind: "company" | "individual" | null;
  companyName: string | null;
  website: string | null;
  onboarded: boolean;
}

const store = (): Storage | null => (typeof localStorage === "undefined" ? null : localStorage);

export function readJson(key: string): unknown {
  try { return JSON.parse(store()?.getItem(key) ?? "null"); } catch { return null; }
}
export function readText(key: string): string | null {
  try { return store()?.getItem(key) ?? null; } catch { return null; }
}
export function write(key: string, value: string | null): void {
  try {
    if (value === null) store()?.removeItem(key);
    else store()?.setItem(key, value);
  } catch {
    // Storage full or blocked: the in-memory state and the database still have it.
  }
}
export const writeJson = (key: string, value: unknown) => write(key, value == null ? null : JSON.stringify(value));

export function readLocalProfile(): LocalProfile | null {
  const p = readJson(LS_PROFILE);
  return p && typeof p === "object" ? (p as LocalProfile) : null;
}

/** Everything this browser holds that could be copied into an empty account. */
export interface LocalData {
  profile: LocalProfile | null;
  brand: Record<string, unknown> | null;
  doc: Record<string, unknown> | null;
  name: string;
  projectId: string | null;
}

const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

export function readLocal(): LocalData {
  return {
    profile: readLocalProfile(),
    brand: obj(readJson(LS_BRAND)),
    doc: obj(readJson(LS_DOC)),
    name: readText(LS_NAME) ?? "",
    projectId: readText(LS_PROJECT),
  };
}
