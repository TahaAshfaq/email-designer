import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeFakeSupabase, SUPABASE_ENV, userClaims } from "./fake-supabase";

const fake = makeFakeSupabase();
vi.mock("@supabase/ssr", async (orig) => ({ ...(await orig<typeof import("@supabase/ssr")>()), createServerClient: fake.createServerClient }));

// Paid / outbound dependencies: a protected route must never reach them for an anonymous caller.
const anthropicCtor = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    constructor(...args: unknown[]) {
      anthropicCtor(...args);
    }
  },
}));
const blobPut = vi.fn();
vi.mock("@vercel/blob", () => ({ put: blobPut }));
const handleUpload = vi.fn();
vi.mock("@vercel/blob/client", () => ({ handleUpload }));

const { API_ROUTES } = await import("@/lib/auth/routes");
const { requireUser } = await import("@/lib/auth/require");
const { SESSION_COOKIE, signSession } = await import("@/lib/auth/session");

const API_DIR = join(process.cwd(), "src", "app", "api");
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

function routeFiles(dir = API_DIR): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return routeFiles(p);
    return name === "route.ts" ? [p] : [];
  });
}
const keyOf = (file: string) => relative(API_DIR, file).split(sep).slice(0, -1).join("/");
const exportedMethods = (src: string) =>
  METHODS.filter((m) => new RegExp(`export\\s+(async\\s+)?function\\s+${m}\\b|export\\s+const\\s+${m}\\b`).test(src));

describe("API route access list", () => {
  const files = routeFiles();

  it("finds the route files", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files.map((f) => [keyOf(f), f]))("%s is listed with exactly its methods", (key, file) => {
    const listed = API_ROUTES[key];
    expect(listed, `src/app/api/${key}/route.ts is not in src/lib/auth/routes.ts: mark each method public or protected`).toBeDefined();
    expect(Object.keys(listed!).sort()).toEqual(exportedMethods(readFileSync(file, "utf8")).sort());
  });

  it("has no stale entries", () => {
    const keys = new Set(files.map(keyOf));
    expect(Object.keys(API_ROUTES).filter((k) => !keys.has(k))).toEqual([]);
  });

  it.each(files.filter((f) => Object.values(API_ROUTES[keyOf(f)] ?? {}).includes("protected")).map((f) => [keyOf(f), f]))(
    "%s imports requireUser",
    (_key, file) => {
      expect(readFileSync(file, "utf8")).toMatch(/import\s*\{[^}]*\brequireUser\b[^}]*\}\s*from\s*["']@\/lib\/auth\/require["']/);
    },
  );
});

/** A plausible request per protected handler, so a 401 can't be explained by a bad body. */
function anonymousRequest(key: string, method: string): Request {
  const base = `http://localhost:3000/api/${key}`;
  if (key === "brand/extract") return new Request(`${base}?url=${encodeURIComponent("https://example.com")}`);
  if (key === "company/lookup") return new Request(`${base}?name=Acme`);
  if (key === "upload") {
    const fd = new FormData();
    fd.set("file", new File([new Uint8Array([137, 80, 78, 71])], "a.png", { type: "image/png" }));
    return new Request(base, { method, body: fd });
  }
  if (key === "upload/client") {
    return new Request(base, { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "blob.generate-client-token", payload: { pathname: "videos/a.mp4", clientPayload: null, multipart: false } }) });
  }
  if (key === "generate") {
    return new Request(base, { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "generate", input: { prompt: "A launch email" } }) });
  }
  return new Request(base, { method });
}

type RouteModule = Record<string, (req: Request) => Promise<Response>>;
const routeModules = import.meta.glob<RouteModule>("../src/app/api/**/route.ts");
const loadRoute = (key: string) => {
  const load = routeModules[`../src/app/api/${key}/route.ts`];
  if (!load) throw new Error(`no route file for ${key}`);
  return load();
};

const protectedHandlers = Object.entries(API_ROUTES).flatMap(([key, methods]) =>
  Object.entries(methods).filter(([, access]) => access === "protected").map(([method]) => [key, method] as const),
);

describe.each([
  ["with Supabase", () => Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v))],
  ["without Supabase", () => { vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", ""); vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""); }],
])("protected routes refuse anonymous callers (%s)", (_label, setEnv) => {
  const fetchSpy = vi.fn(async () => {
    throw new Error("outbound fetch from a protected route without a user");
  });

  beforeEach(() => {
    vi.clearAllMocks();
    setEnv();
    vi.stubEnv("AUTH_SECRET", "test-secret");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test-not-used");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_test_not_used");
    vi.stubGlobal("fetch", fetchSpy);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fake.auth.getClaims.mockImplementation(async () => ({ data: null, error: null }));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each(protectedHandlers)("%s %s → 401, nothing paid or outbound", async (key, method) => {
    const mod = await loadRoute(key);
    const res = await mod[method](anonymousRequest(key, method));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Sign in to continue." });
    expect(anthropicCtor).not.toHaveBeenCalled();
    expect(blobPut).not.toHaveBeenCalled();
    expect(handleUpload).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("requireUser", () => {
  const req = (headers: Record<string, string> = {}) => new Request("http://localhost:3000/api/generate?secret=abc", { method: "POST", headers });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_SECRET", "test-secret");
    fake.auth.getClaims.mockImplementation(async () => ({ data: null, error: null }));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("with Supabase: accepts a verified cookie session", async () => {
    Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v));
    fake.auth.getClaims.mockResolvedValueOnce({ data: { claims: userClaims() }, error: null });
    const user = await requireUser(req({ cookie: "sb-test-auth-token=x" }));
    expect(user).not.toBeInstanceOf(Response);
    expect((user as { id: string }).id).toBe("11111111-1111-1111-1111-111111111111");
  });

  it("with Supabase: accepts a verified Bearer token", async () => {
    Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v));
    fake.auth.getClaims.mockResolvedValueOnce({ data: { claims: userClaims() }, error: null });
    const user = await requireUser(req({ authorization: "Bearer the.jwt.token" }));
    expect(fake.auth.getClaims).toHaveBeenCalledWith("the.jwt.token");
    expect(user).not.toBeInstanceOf(Response);
  });

  it("with Supabase: a preview session cookie does not count", async () => {
    Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    const res = await requireUser(req({ cookie: `${SESSION_COOKIE}=${token}` }));
    expect(res).toBeInstanceOf(Response);
    expect((res as Response).status).toBe(401);
  });

  it("without Supabase: a preview session counts (MVP only, D-006)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    const user = await requireUser(req({ cookie: `${SESSION_COOKIE}=${token}` }));
    expect(user).toMatchObject({ id: "preview", preview: true });
  });

  it("logs the method and path only, never the query or headers", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await requireUser(req({ authorization: "Bearer leaked" }));
    expect(warn).toHaveBeenCalledWith("[auth] 401 POST /api/generate");
  });
});
