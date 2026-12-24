/**
 * Where to send the user after sign-in: a same-site path only, never another origin. Anything
 * that isn't a plain absolute path ("https://…", "//evil.com", "/\\evil.com", control characters)
 * falls back to `fallback`.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/onboarding"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(next)) return fallback;
  try {
    const base = "http://same.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
