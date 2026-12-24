import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, signSession } from "./session";
import { previewProvider, readCookie } from "./preview";

const req = (cookie?: string) => new Request("http://localhost/api/x", cookie ? { headers: { cookie } } : undefined);

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("GOOGLE_CLIENT_ID", "");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("readCookie", () => {
  it("finds a cookie among others", () => {
    expect(readCookie(req("a=1; emolu_session=abc.def; b=2"), SESSION_COOKIE)).toBe("abc.def");
  });
  it("does not match a cookie whose name only ends with the wanted name", () => {
    expect(readCookie(req("xemolu_session=abc.def"), SESSION_COOKIE)).toBeUndefined();
  });
  it("returns undefined without a Cookie header", () => {
    expect(readCookie(req(), SESSION_COOKIE)).toBeUndefined();
  });
});

describe("previewProvider.getUser", () => {
  it("reads a valid preview session", async () => {
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    expect(await previewProvider.getUser(req(`${SESSION_COOKIE}=${token}`))).toEqual({
      id: "preview", email: null, name: null, picture: null, preview: true,
    });
  });

  it("reads a non-preview session without a preview flag", async () => {
    const token = await signSession({ sub: "g-123", email: "a@b.co", name: "A", picture: "https://x/p.png" });
    expect(await previewProvider.getUser(req(`${SESSION_COOKIE}=${token}`))).toEqual({
      id: "g-123", email: "a@b.co", name: "A", picture: "https://x/p.png",
    });
  });

  it("returns null without a cookie", async () => {
    expect(await previewProvider.getUser(req())).toBeNull();
  });

  it("rejects a tampered body", async () => {
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    const [, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "admin", exp: 9e9 })).toString("base64url");
    expect(await previewProvider.getUser(req(`${SESSION_COOKIE}=${forged}.${sig}`))).toBeNull();
  });

  it("rejects a token signed with another secret", async () => {
    vi.stubEnv("AUTH_SECRET", "other-secret");
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    vi.stubEnv("AUTH_SECRET", "test-secret");
    expect(await previewProvider.getUser(req(`${SESSION_COOKIE}=${token}`))).toBeNull();
  });

  it("rejects an expired session", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    vi.setSystemTime(new Date("2026-03-01T00:00:00Z")); // past the 30-day expiry
    expect(await previewProvider.getUser(req(`${SESSION_COOKIE}=${token}`))).toBeNull();
  });

  it("rejects garbage", async () => {
    expect(await previewProvider.getUser(req(`${SESSION_COOKIE}=not-a-token`))).toBeNull();
    expect(await previewProvider.getUser(req(`${SESSION_COOKIE}=a.b`))).toBeNull();
  });
});

describe("previewProvider.signOut", () => {
  it("clears the session cookie", async () => {
    const res = NextResponse.json({ ok: true });
    await previewProvider.signOut(req(), res);
    expect(res.headers.get("set-cookie")).toMatch(new RegExp(`^${SESSION_COOKIE}=;`));
  });
});

describe("previewProvider.configured", () => {
  it("is false while Google isn't configured", () => {
    expect(previewProvider.configured).toBe(false);
  });
  it("is true once Google env vars are set", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    expect(previewProvider.configured).toBe(true);
  });
});
