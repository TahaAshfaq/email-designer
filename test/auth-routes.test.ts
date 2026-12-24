import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeFakeSupabase, SUPABASE_ENV, userClaims } from "./fake-supabase";

const fake = makeFakeSupabase();
vi.mock("@supabase/ssr", async (orig) => ({ ...(await orig<typeof import("@supabase/ssr")>()), createServerClient: fake.createServerClient }));

const callback = await import("@/app/api/auth/callback/route");
const google = await import("@/app/api/auth/google/route");
const me = await import("@/app/api/auth/me/route");
const logout = await import("@/app/api/auth/logout/route");
const email = await import("@/app/api/auth/email/route");
const preview = await import("@/app/api/auth/preview/route");
const { SESSION_COOKIE, signSession } = await import("@/lib/auth/session");

const ORIGIN = "http://localhost:3000";
const get = (path: string, headers: Record<string, string> = {}) => new Request(`${ORIGIN}${path}`, { headers });
const post = (path: string, headers: Record<string, string> = {}) => new Request(`${ORIGIN}${path}`, { method: "POST", headers });

const withSupabase = () => {
  for (const [k, v] of Object.entries(SUPABASE_ENV)) vi.stubEnv(k, v);
};
const withoutSupabase = () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  fake.auth.getClaims.mockImplementation(async () => ({ data: null, error: null }));
  fake.auth.exchangeCodeForSession.mockImplementation(async () => ({ data: {}, error: null }));
});
afterEach(() => vi.unstubAllEnvs());

describe("GET /api/auth/callback", () => {
  beforeEach(withSupabase);

  it("exchanges the code, sets session cookies and goes to /onboarding", async () => {
    fake.auth.exchangeCodeForSession.mockImplementationOnce(async () => {
      await fake.setCookies([{ name: "sb-test-auth-token", value: "session", options: { path: "/", httpOnly: true } }]);
      return { data: {}, error: null };
    });
    const res = await callback.GET(get("/api/auth/callback?code=abc"));
    expect(fake.auth.exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(`${ORIGIN}/onboarding`);
    expect(res.cookies.get("sb-test-auth-token")?.value).toBe("session");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("follows a same-site next", async () => {
    const res = await callback.GET(get("/api/auth/callback?code=abc&next=%2Fapp"));
    expect(res.headers.get("location")).toBe(`${ORIGIN}/app`);
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com"])("never redirects off-site (next=%s)", async (next) => {
    const res = await callback.GET(get(`/api/auth/callback?code=abc&next=${encodeURIComponent(next)}`));
    expect(res.headers.get("location")).toBe(`${ORIGIN}/onboarding`);
  });

  it("sends a missing code to /signup?error=state", async () => {
    const res = await callback.GET(get("/api/auth/callback"));
    expect(res.headers.get("location")).toBe(`${ORIGIN}/signup?error=state`);
    expect(fake.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("sends a cancelled consent to /signup?error=cancelled", async () => {
    const res = await callback.GET(get("/api/auth/callback?error=access_denied"));
    expect(res.headers.get("location")).toBe(`${ORIGIN}/signup?error=cancelled`);
  });

  it("sends a rejected or failed exchange back to /signup", async () => {
    fake.auth.exchangeCodeForSession.mockResolvedValueOnce({ data: null, error: new Error("bad code") });
    expect((await callback.GET(get("/api/auth/callback?code=x"))).headers.get("location")).toBe(`${ORIGIN}/signup?error=state`);
    fake.auth.exchangeCodeForSession.mockRejectedValueOnce(new Error("offline"));
    expect((await callback.GET(get("/api/auth/callback?code=x"))).headers.get("location")).toBe(`${ORIGIN}/signup?error=network`);
  });

  it("refuses without Supabase configured", async () => {
    withoutSupabase();
    const res = await callback.GET(get("/api/auth/callback?code=abc"));
    expect(res.headers.get("location")).toBe(`${ORIGIN}/signup?error=google-not-configured`);
  });
});

describe("GET /api/auth/google", () => {
  it("with Supabase: redirects to the provider URL with the callback and keeps the PKCE cookie", async () => {
    withSupabase();
    fake.auth.signInWithOAuth.mockImplementationOnce(async () => {
      await fake.setCookies([{ name: "sb-test-auth-token-code-verifier", value: "v", options: { path: "/" } }]);
      return { data: { url: "https://test-project.supabase.co/auth/v1/authorize?provider=google" }, error: null };
    });
    const res = await google.GET(get("/api/auth/google?next=%2Fapp"));
    expect(fake.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${ORIGIN}/api/auth/callback?next=%2Fapp`, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
    });
    expect(res.headers.get("location")).toBe("https://test-project.supabase.co/auth/v1/authorize?provider=google");
    expect(res.cookies.get("sb-test-auth-token-code-verifier")?.value).toBe("v");
  });

  it("with Supabase: an off-site next becomes /onboarding", async () => {
    withSupabase();
    fake.auth.signInWithOAuth.mockResolvedValueOnce({ data: { url: "https://x" }, error: null });
    await google.GET(get("/api/auth/google?next=https%3A%2F%2Fevil.com"));
    expect(fake.auth.signInWithOAuth.mock.calls[0][0]).toMatchObject({ options: { redirectTo: `${ORIGIN}/api/auth/callback?next=%2Fonboarding` } });
  });

  it("with Supabase: an error goes to /signup?error=network", async () => {
    withSupabase();
    fake.auth.signInWithOAuth.mockResolvedValueOnce({ data: { url: null }, error: new Error("provider disabled") });
    expect((await google.GET(get("/api/auth/google"))).headers.get("location")).toBe(`${ORIGIN}/signup?error=network`);
  });

  it("without Supabase or Google: unchanged, says Google isn't configured", async () => {
    withoutSupabase();
    const res = await google.GET(get("/api/auth/google"));
    expect(res.headers.get("location")).toBe(`${ORIGIN}/signup?error=google-not-configured`);
    expect(fake.createServerClient).not.toHaveBeenCalled();
  });
});

describe("GET /api/auth/me", () => {
  it("with Supabase: maps the verified user to the old response shape", async () => {
    withSupabase();
    fake.auth.getClaims.mockResolvedValueOnce({ data: { claims: userClaims() }, error: null });
    const body = await (await me.GET(get("/api/auth/me", { cookie: "sb-test-auth-token=x" }))).json();
    expect(body).toEqual({
      user: { sub: "11111111-1111-1111-1111-111111111111", email: "taha@example.com", name: "Taha A", picture: "https://lh3.example.com/a.png" },
      googleConfigured: true,
      emailSignIn: true,
    });
  });

  it("with Supabase: null when signed out", async () => {
    withSupabase();
    expect(await (await me.GET(get("/api/auth/me"))).json()).toEqual({ user: null, googleConfigured: true, emailSignIn: true });
  });

  it("without Supabase: the preview session, exactly as before", async () => {
    withoutSupabase();
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    const res = await me.GET(get("/api/auth/me", { cookie: `${SESSION_COOKIE}=${token}` }));
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ user: { sub: "preview", email: null, name: null, picture: null, preview: true }, googleConfigured: false, emailSignIn: false });
  });
});

describe("POST /api/auth/logout", () => {
  it("with Supabase: signs out locally and clears cookies", async () => {
    withSupabase();
    const res = await logout.POST(post("/api/auth/logout", { cookie: "sb-test-auth-token=x" }));
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(res.headers.getSetCookie().join("\n")).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
  });

  it("without Supabase: clears the session cookie, as before", async () => {
    withoutSupabase();
    const res = await logout.POST(post("/api/auth/logout"));
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.getSetCookie().join("\n")).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
    expect(fake.createServerClient).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/preview", () => {
  it("works while nothing real is configured", async () => {
    withoutSupabase();
    const res = await preview.POST(post("/api/auth/preview"));
    expect(res.status).toBe(200);
    expect(res.cookies.get(SESSION_COOKIE)?.value).toBeTruthy();
  });

  it("is refused once Supabase is configured", async () => {
    withSupabase();
    const res = await preview.POST(post("/api/auth/preview"));
    expect(res.status).toBe(403);
    expect(res.cookies.get(SESSION_COOKIE)).toBeUndefined();
  });

  it("is refused once the old Google flow is configured", async () => {
    withoutSupabase();
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    expect((await preview.POST(post("/api/auth/preview"))).status).toBe(403);
  });
});

describe("POST /api/auth/email", () => {
  const send = (body: unknown) =>
    email.POST(new Request(`${ORIGIN}/api/auth/email`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

  it("sends a magic link that returns through the callback, and keeps the PKCE cookie", async () => {
    withSupabase();
    fake.auth.signInWithOtp.mockImplementationOnce(async () => {
      await fake.setCookies([{ name: "sb-test-auth-token-code-verifier", value: "v", options: { path: "/" } }]);
      return { data: {}, error: null };
    });
    const res = await send({ email: "  Taha@Example.com " });
    expect(res.status).toBe(200);
    expect(fake.auth.signInWithOtp).toHaveBeenCalledWith({
      email: "taha@example.com",
      options: { emailRedirectTo: `${ORIGIN}/api/auth/callback?next=%2Fonboarding` },
    });
    expect(res.cookies.get("sb-test-auth-token-code-verifier")?.value).toBe("v");
  });

  it("keeps next same-site", async () => {
    withSupabase();
    await send({ email: "a@b.co", next: "https://evil.com" });
    expect(fake.auth.signInWithOtp.mock.calls[0][0]).toMatchObject({ options: { emailRedirectTo: `${ORIGIN}/api/auth/callback?next=%2Fonboarding` } });
  });

  it.each([{}, { email: "" }, { email: "not-an-email" }, { email: `${"a".repeat(250)}@b.co` }, null])("400 for a bad body (%j), without calling Supabase", async (body) => {
    withSupabase();
    const res = await send(body);
    expect(res.status).toBe(400);
    expect(fake.auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("passes Supabase's email rate limit on as 429", async () => {
    withSupabase();
    fake.auth.signInWithOtp.mockResolvedValueOnce({ data: null, error: Object.assign(new Error("rate"), { status: 429, code: "over_email_send_rate_limit" }) });
    const res = await send({ email: "a@b.co" });
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/Too many/);
  });

  it("502 when Supabase fails or is unreachable", async () => {
    withSupabase();
    fake.auth.signInWithOtp.mockResolvedValueOnce({ data: null, error: Object.assign(new Error("smtp"), { status: 500 }) });
    expect((await send({ email: "a@b.co" })).status).toBe(502);
    fake.auth.signInWithOtp.mockRejectedValueOnce(new Error("offline"));
    expect((await send({ email: "a@b.co" })).status).toBe(502);
  });

  it("503 without Supabase", async () => {
    withoutSupabase();
    expect((await send({ email: "a@b.co" })).status).toBe(503);
    expect(fake.createServerClient).not.toHaveBeenCalled();
  });
});
