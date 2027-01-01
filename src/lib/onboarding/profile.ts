"use client";

import { LS_BRAND, LS_PROFILE, type LocalProfile, readLocalProfile, writeJson } from "@/lib/account/local";

/** What onboarding learned about the user, cached in this browser (the account copy is in the database, FR-002). */
export type Profile = LocalProfile;
export { LS_BRAND };

export function loadProfile(): Profile | null {
  return readLocalProfile();
}
export function saveProfile(p: Profile) {
  writeJson(LS_PROFILE, p);
}

export interface Me { user: { sub: string; name: string | null; email: string | null; picture: string | null; preview?: boolean } | null; googleConfigured: boolean; emailSignIn?: boolean }
export async function fetchMe(): Promise<Me> {
  try { return await (await fetch("/api/auth/me", { cache: "no-store" })).json(); } catch { return { user: null, googleConfigured: false }; }
}
