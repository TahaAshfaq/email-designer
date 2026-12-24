/**
 * Browser side: if a protected API call says the session has ended (401), send the user to sign
 * in again. Their work in localStorage (current email, brand, profile) is kept. Returns true when
 * it redirected, so the caller can stop.
 */
export function signedOutRedirect(res: Response): boolean {
  if (res.status !== 401) return false;
  if (typeof window !== "undefined") window.location.replace("/signup?error=expired");
  return true;
}
