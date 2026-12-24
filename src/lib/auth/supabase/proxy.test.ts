import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { makeFakeSupabase, SUPABASE_ENV } from "../../../../test/fake-supabase";

const fake = makeFakeSupabase();
vi.mock("@supabase/ssr", async (orig) => ({ ...(await orig<typeof import("@supabase/ssr")>()), createServerClient: fake.createServerClient }));

const { updateSession } = await import("./proxy");

const page = (cookie?: string) => new NextRequest("http://localhost:3000/app", cookie ? { headers: { cookie } } : undefined);

beforeEach(() => {
  vi.clearAllMocks();
  fake.auth.getClaims.mockImplementation(async () => ({ data: null, error: null }));
});
afterEach(() => vi.unstubAllEnvs());

describe("updateSession without Supabase env", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  });

  it("passes the request through untouched and never builds a client", async () => {
    const res = await updateSession(page("emolu_session=abc.def"));
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(fake.createServerClient).not.toHaveBeenCalled();
  });
});

describe("updateSession with Supabase env", () => {
  beforeEach(() => {
    for (const [k, v] of Object.entries(SUPABASE_ENV)) vi.stubEnv(k, v);
  });

  it("checks the session once and passes through when nothing changes", async () => {
    const res = await updateSession(page());
    expect(fake.createServerClient).toHaveBeenCalledWith(SUPABASE_ENV.NEXT_PUBLIC_SUPABASE_URL, SUPABASE_ENV.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, expect.anything());
    expect(fake.auth.getClaims).toHaveBeenCalledTimes(1);
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("reads the incoming cookies", async () => {
    await updateSession(page("sb-test-auth-token=old; other=1"));
    expect(await fake.state.cookies!.getAll()).toEqual(expect.arrayContaining([{ name: "sb-test-auth-token", value: "old" }]));
  });

  it("writes refreshed cookies to the browser and to the request behind the proxy", async () => {
    fake.auth.getClaims.mockImplementation(async () => {
      await fake.setCookies([{ name: "sb-test-auth-token", value: "new", options: { path: "/", httpOnly: true } }]);
      return { data: null, error: null };
    });
    const req = page("sb-test-auth-token=old");
    const res = await updateSession(req);
    expect(res.cookies.get("sb-test-auth-token")?.value).toBe("new");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(req.cookies.get("sb-test-auth-token")?.value).toBe("new");
    // The forwarded request headers carry the new cookie to the page/route handler.
    expect(res.headers.get("x-middleware-request-cookie")).toContain("sb-test-auth-token=new");
  });
});
