"use client";

/** What onboarding learned about the user, kept in this browser (there's no database yet). */
export interface Profile {
  user: string; // session sub
  kind: "company" | "individual" | null;
  companyName: string | null;
  website: string | null;
  onboarded: boolean;
}

const KEY = "aed.profile.v1";
export const LS_BRAND = "aed.brand.v1";

export function loadProfile(): Profile | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; }
}
export function saveProfile(p: Profile) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

export interface Me { user: { sub: string; name: string | null; email: string | null; picture: string | null; preview?: boolean } | null; googleConfigured: boolean; emailSignIn?: boolean }
export async function fetchMe(): Promise<Me> {
  try { return await (await fetch("/api/auth/me", { cache: "no-store" })).json(); } catch { return { user: null, googleConfigured: false }; }
}
