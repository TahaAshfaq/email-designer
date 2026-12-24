import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";
import { makeFakeSupabase, SUPABASE_ENV, userClaims } from "../../../../test/fake-supabase";

const fake = makeFakeSupabase();
vi.mock("@supabase/ssr", async (orig) => ({ ...(await orig<typeof import("@supabase/ssr")>()), createServerClient: fake.createServerClient }));

const { bearerToken, claimsToUser, supabaseProvider } = await import("./provider");

const req = (headers: Record<string, string> = {}) => new Request("http://localhost:3000/api/x", { headers });

beforeEach(() => {
  vi.clearAllMocks();
  for (const [k, v] of Object.entries(SUPABASE_ENV)) vi.stubEnv(k, v);
  fake.auth.getClaims.mockImplementation(async () => ({ data: null, error: null }));
});
afterEach(() => vi.unstubAllEnvs());

describe("claimsToUser", () => {
  it("maps Google metadata to the user", () => {
    expect(claimsToUser(userClaims())).toEqual({
      id: "11111111-1111-1111-1111-111111111111",
      email: "taha@example.com",
      name: "Taha A",
      picture: "https://lh3.example.com/a.png",
    });
  });
  it("falls back to name/picture and to nulls", () => {
    expect(claimsToUser(userClaims({ user_metadata: { name: "N", picture: "https://p" } }))).toMatchObject({ name: "N", picture: "https://p" });
    expect(claimsToUser(userClaims({ email: undefined, user_metadata: undefined }))).toMatchObject({ email: null, name: null, picture: null });
  });
  it("rejects anything that isn't a signed-in user", () => {
    expect(claimsToUser(null)).toBeNull();
    expect(claimsToUser(userClaims({ role: "anon" }))).toBeNull();
    expect(claimsToUser(userClaims({ role: "service_role" }))).toBeNull();
    expect(claimsToUser(userClaims({ is_anonymous: true }))).toBeNull();
    expect(claimsToUser(userClaims({ sub: "" }))).toBeNull();
  });
});

describe("bearerToken", () => {
  it("reads a Bearer token, case-insensitively", () => {
    expect(bearerToken(req({ authorization: "Bearer abc.def.ghi" }))).toBe("abc.def.ghi");
    expect(bearerToken(req({ authorization: "bearer abc" }))).toBe("abc");
  });
  it("ignores other schemes and malformed values", () => {
    expect(bearerToken(req({ authorization: "Basic xyz" }))).toBeNull();
    expect(bearerToken(req({ authorization: "Bearer a b" }))).toBeNull();
    expect(bearerToken(req())).toBeNull();
  });
});

describe("supabaseProvider.getUser", () => {
  it("verifies the cookie session with getClaims()", async () => {
    fake.auth.getClaims.mockResolvedValueOnce({ data: { claims: userClaims() }, error: null });
    const user = await supabaseProvider.getUser(req({ cookie: "sb-test-auth-token=x" }));
    expect(fake.auth.getClaims).toHaveBeenCalledWith();
    expect(user?.id).toBe("11111111-1111-1111-1111-111111111111");
  });

  it("verifies a Bearer token with getClaims(token)", async () => {
    fake.auth.getClaims.mockResolvedValueOnce({ data: { claims: userClaims() }, error: null });
    const user = await supabaseProvider.getUser(req({ authorization: "Bearer the.jwt.token" }));
    expect(fake.auth.getClaims).toHaveBeenCalledWith("the.jwt.token");
    expect(user?.email).toBe("taha@example.com");
  });

  it("returns null with no session, on a verification error, or if the client throws", async () => {
    expect(await supabaseProvider.getUser(req())).toBeNull();
    fake.auth.getClaims.mockResolvedValueOnce({ data: null, error: new Error("invalid JWT") });
    expect(await supabaseProvider.getUser(req({ authorization: "Bearer bad" }))).toBeNull();
    fake.auth.getClaims.mockRejectedValueOnce(new Error("network"));
    expect(await supabaseProvider.getUser(req({ cookie: "sb-test-auth-token=x" }))).toBeNull();
  });
});

describe("supabaseProvider.signOut", () => {
  it("signs out this session, clears Supabase cookies and the old session cookie", async () => {
    fake.auth.signOut.mockImplementationOnce(async () => {
      await fake.setCookies([{ name: "sb-test-auth-token", value: "", options: { path: "/", maxAge: 0 } }]);
      return { error: null };
    });
    const res = NextResponse.json({ ok: true });
    await supabaseProvider.signOut(req({ cookie: "sb-test-auth-token=x; emolu_session=a.b" }), res);
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    const setCookie = res.headers.getSetCookie().join("\n");
    expect(setCookie).toMatch(/sb-test-auth-token=;/);
    expect(setCookie).toMatch(/emolu_session=;/);
  });

  it("still clears cookies if Supabase sign-out fails", async () => {
    fake.auth.signOut.mockRejectedValueOnce(new Error("network"));
    const res = NextResponse.json({ ok: true });
    await supabaseProvider.signOut(req(), res);
    expect(res.headers.getSetCookie().join("\n")).toMatch(/emolu_session=;/);
  });
});
