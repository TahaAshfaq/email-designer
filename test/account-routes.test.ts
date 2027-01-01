import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeFakeSupabase, SUPABASE_ENV, userClaims } from "./fake-supabase";

const fake = makeFakeSupabase();
vi.mock("@supabase/ssr", async (orig) => ({ ...(await orig<typeof import("@supabase/ssr")>()), createServerClient: fake.createServerClient }));

const accountRoute = await import("@/app/api/account/route");
const profileRoute = await import("@/app/api/account/profile/route");
const brandRoute = await import("@/app/api/account/brand/route");
const importRoute = await import("@/app/api/account/import/route");
const projectsRoute = await import("@/app/api/projects/route");
const projectRoute = await import("@/app/api/projects/[id]/route");
const { DEFAULT_BRAND, normalizeDoc } = await import("@/lib/email/defaults");

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ORIGIN = "http://localhost:3000";
const signedIn = { cookie: "sb-test-auth-token=x" };
const req = (method: string, path: string, body?: unknown, headers: Record<string, string> = signedIn) =>
  new Request(`${ORIGIN}${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const doc = (headline = "Hi") => normalizeDoc({ sections: [{ type: "hero", id: "s_hero", headline }] }, DEFAULT_BRAND);
const as = (uid: string) => {
  fake.db.state.uid = uid;
  fake.auth.getClaims.mockImplementation(async () => ({ data: { claims: userClaims({ sub: uid }) }, error: null }));
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const t of Object.keys(fake.db.tables)) fake.db.tables[t] = [];
  fake.db.state.missing.clear();
  fake.db.state.failNext.clear();
  Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v));
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  as(A);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/account", () => {
  it("an empty account", async () => {
    const res = await accountRoute.GET(req("GET", "/api/account"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ available: true, profile: null, brand: null, latestProjectId: null, usage: { runs: 0, cap: 15 } });
  });

  it("tables not created yet → 200 {available:false}", async () => {
    fake.db.state.missing.add("profiles");
    const res = await accountRoute.GET(req("GET", "/api/account"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ available: false });
  });

  it("database error → 503 try again", async () => {
    fake.db.state.failNext.set("profiles", { code: "57014", message: "timeout" });
    const res = await accountRoute.GET(req("GET", "/api/account"));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("Couldn't reach your account. Please try again.");
  });

  it("no Supabase (preview mode) → 503 {available:false}", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const { SESSION_COOKIE, signSession } = await import("@/lib/auth/session");
    const token = await signSession({ sub: "preview", email: null, name: null, picture: null, preview: true });
    const res = await accountRoute.GET(req("GET", "/api/account", undefined, { cookie: `${SESSION_COOKIE}=${token}` }));
    expect(res.status).toBe(503);
    expect((await res.json()).available).toBe(false);
  });
});

describe("PUT /api/account/profile and /brand", () => {
  it("saves a profile", async () => {
    const res = await profileRoute.PUT(req("PUT", "/api/account/profile", { kind: "company", companyName: " Acme ", website: "acme.com", onboarded: true }));
    expect(res.status).toBe(200);
    const acc = await (await accountRoute.GET(req("GET", "/api/account"))).json();
    expect(acc.profile).toMatchObject({ kind: "company", companyName: "Acme", onboarded: true });
  });

  it.each([{}, { kind: "robot", companyName: null, website: null, onboarded: true }, { kind: null, companyName: "x".repeat(201), website: null, onboarded: false }])(
    "rejects a bad profile %#",
    async (body) => {
      expect((await profileRoute.PUT(req("PUT", "/api/account/profile", body))).status).toBe(400);
    },
  );

  it("saves a brand, normalised", async () => {
    const res = await brandRoute.PUT(req("PUT", "/api/account/brand", { brand: { name: "Acme", primaryColor: "#123456", junk: true } }));
    expect(res.status).toBe(200);
    const saved = fake.db.tables.brands[0].data as Record<string, unknown>;
    expect(saved).toMatchObject({ name: "Acme", primaryColor: "#123456" });
    expect(saved).not.toHaveProperty("junk");
  });

  it("rejects a brand that isn't an object", async () => {
    expect((await brandRoute.PUT(req("PUT", "/api/account/brand", { brand: "red" }))).status).toBe(400);
  });
});

describe("POST /api/account/import", () => {
  const local = {
    profile: { user: "old-preview-id", kind: "company", companyName: "Acme", website: "acme.com", onboarded: true },
    brand: { name: "Acme", primaryColor: "#123456" },
    project: { name: "Launch", doc: doc() },
  };

  it("copies browser data into an empty account", async () => {
    const res = await importRoute.POST(req("POST", "/api/account/import", local));
    const body = await res.json();
    expect(body.imported).toBe(true);
    const acc = await (await accountRoute.GET(req("GET", "/api/account"))).json();
    expect(acc.profile).toMatchObject({ kind: "company", companyName: "Acme", onboarded: true });
    expect(acc.brand.name).toBe("Acme");
    expect(acc.latestProjectId).toBe(body.projectId);
    const project = await (await projectRoute.GET(req("GET", `/api/projects/${body.projectId}`), ctx(body.projectId))).json();
    expect(project.project).toMatchObject({ name: "Launch", doc: doc() });
  });

  it("only once, and never over existing data", async () => {
    await importRoute.POST(req("POST", "/api/account/import", local));
    const again = await (await importRoute.POST(req("POST", "/api/account/import", { ...local, brand: { name: "Other" } }))).json();
    expect(again).toEqual({ imported: false, projectId: null });
    expect((fake.db.tables.brands[0].data as { name: string }).name).toBe("Acme");
  });

  it("cleans old data instead of rejecting it", async () => {
    const res = await importRoute.POST(req("POST", "/api/account/import", { profile: { kind: "alien", companyName: "x".repeat(300), onboarded: "yes" }, project: { name: 42, doc: { sections: "nope" } } }));
    expect((await res.json()).imported).toBe(true);
    expect(fake.db.tables.profiles[0]).toMatchObject({ kind: null, onboarded: false });
    expect((fake.db.tables.profiles[0].company_name as string).length).toBe(200);
    expect(fake.db.tables.projects[0]).toMatchObject({ name: "" });
  });

  it("rejects a body that isn't the right shape", async () => {
    expect((await importRoute.POST(req("POST", "/api/account/import", { brand: "red" }))).status).toBe(400);
    expect((await importRoute.POST(req("POST", "/api/account/import", "nope"))).status).toBe(400);
  });
});

describe("/api/projects", () => {
  const create = async (name: string, d = doc()) => (await (await projectsRoute.POST(req("POST", "/api/projects", { name, doc: d }))).json()).project;

  it("creates, lists newest first, opens, saves and deletes", async () => {
    const one = await create("One");
    const two = await create("Two");
    const list = await (await projectsRoute.GET(req("GET", "/api/projects"))).json();
    expect(list.projects.map((p: { name: string }) => p.name)).toEqual(["Two", "One"]);

    const saved = await projectRoute.PUT(req("PUT", `/api/projects/${one.id}`, { name: "One v2", doc: doc("Changed") }), ctx(one.id));
    expect(saved.status).toBe(200);
    const opened = await (await projectRoute.GET(req("GET", `/api/projects/${one.id}`), ctx(one.id))).json();
    expect(opened.project).toMatchObject({ name: "One v2", doc: doc("Changed") });

    expect((await projectRoute.DELETE(req("DELETE", `/api/projects/${two.id}`), ctx(two.id))).status).toBe(200);
    const after = await (await projectsRoute.GET(req("GET", "/api/projects"))).json();
    expect(after.projects.map((p: { name: string }) => p.name)).toEqual(["One v2"]);
  });

  it("returns 201 on create", async () => {
    expect((await projectsRoute.POST(req("POST", "/api/projects", { doc: doc() }))).status).toBe(201);
  });

  it("someone else's project is a 404 for every method", async () => {
    const mine = await create("A's");
    as(B);
    expect((await projectRoute.GET(req("GET", `/api/projects/${mine.id}`), ctx(mine.id))).status).toBe(404);
    expect((await projectRoute.PUT(req("PUT", `/api/projects/${mine.id}`, { name: "x", doc: doc() }), ctx(mine.id))).status).toBe(404);
    expect((await projectRoute.DELETE(req("DELETE", `/api/projects/${mine.id}`), ctx(mine.id))).status).toBe(404);
    expect((await (await projectsRoute.GET(req("GET", "/api/projects"))).json()).projects).toEqual([]);
    as(A);
    expect((await projectRoute.GET(req("GET", `/api/projects/${mine.id}`), ctx(mine.id))).status).toBe(200);
  });

  it("a malformed id is a 404", async () => {
    expect((await projectRoute.GET(req("GET", "/api/projects/nope"), ctx("nope"))).status).toBe(404);
  });

  it("rejects a bad body", async () => {
    expect((await projectsRoute.POST(req("POST", "/api/projects", { name: "x" }))).status).toBe(400);
    expect((await projectsRoute.POST(req("POST", "/api/projects", { name: "x".repeat(201), doc: doc() }))).status).toBe(400);
  });

  it("409 at 100 projects", async () => {
    for (let i = 0; i < 100; i++) await create(`p${i}`);
    const res = await projectsRoute.POST(req("POST", "/api/projects", { name: "one more", doc: doc() }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe("You've reached 100 projects. Delete one to make room.");
  });

  it("works for an API client with a Bearer token", async () => {
    const res = await projectsRoute.POST(req("POST", "/api/projects", { name: "From the API", doc: doc() }, { authorization: "Bearer the.jwt" }));
    expect(res.status).toBe(201);
    expect(fake.state.headers).toEqual({ Authorization: "Bearer the.jwt" });
  });
});
