import "server-only";

/**
 * Sessions without a database: a signed cookie holding who signed in. HMAC-SHA256 with
 * AUTH_SECRET (Web Crypto), 30-day expiry.
 */
export interface SessionUser {
  sub: string;
  email: string | null;
  name: string | null;
  picture: string | null;
  /** True for the preview sign-in used while Google isn't configured. */
  preview?: boolean;
}

export const SESSION_COOKIE = "emolu_session";
export const STATE_COOKIE = "emolu_oauth_state";
const MAX_AGE = 60 * 60 * 24 * 30;

export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.AUTH_SECRET);

const enc = new TextEncoder();
const b64url = (b: ArrayBuffer | Uint8Array) =>
  Buffer.from(b instanceof Uint8Array ? b : new Uint8Array(b)).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function key(): Promise<CryptoKey> {
  // Without AUTH_SECRET only the preview sign-in is possible; it still needs a stable key per deployment.
  const secret = process.env.AUTH_SECRET || `emolu-preview-${process.env.VERCEL_DEPLOYMENT_ID ?? "local"}`;
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(user: SessionUser): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify({ ...user, exp: Math.floor(Date.now() / 1000) + MAX_AGE })));
  const sig = b64url(await crypto.subtle.sign("HMAC", await key(), enc.encode(body)));
  return `${body}.${sig}`;
}

export async function readSession(token: string | undefined): Promise<SessionUser | null> {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".") as [string, string];
  const ok = await crypto.subtle.verify("HMAC", await key(), Buffer.from(sig.replace(/-/g, "+").replace(/_/g, "/"), "base64"), enc.encode(body));
  if (!ok) return null;
  try {
    const data = JSON.parse(Buffer.from(body.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")) as SessionUser & { exp: number };
    if (data.exp < Date.now() / 1000) return null;
    return { sub: data.sub, email: data.email, name: data.name, picture: data.picture, preview: data.preview };
  } catch {
    return null;
  }
}

export const cookieOptions = (secure: boolean) => ({ httpOnly: true, secure, sameSite: "lax" as const, path: "/", maxAge: MAX_AGE });

export function randomToken(bytes = 24): string {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}
