import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FAKE_CAP } from "./fake-db";
import { makeFakeSupabase, SUPABASE_ENV } from "./fake-supabase";

const fake = makeFakeSupabase();
vi.mock("@supabase/ssr", async (orig) => ({ ...(await orig<typeof import("@supabase/ssr")>()), createServerClient: fake.createServerClient }));

const account = await import("@/lib/db/account");
const projects = await import("@/lib/db/projects");
const { aiCapGate, nextUtcMidnight } = await import("@/lib/db/usage");
const { dbFor } = await import("@/lib/db/client");
const { DbMissingError, DbError, ProjectLimitError, isMissing } = await import("@/lib/db/errors");
const { DEFAULT_BRAND, normalizeDoc } = await import("@/lib/email/defaults");
const { TEMPLATES } = await import("@/lib/email/templates");

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const db = { from: fake.db.from, rpc: fake.db.rpc } as unknown as SupabaseClient;
const as = (uid: string | null) => {
  fake.db.state.uid = uid;
};
const doc = (headline = "Hello") => normalizeDoc({ sections: [{ type: "hero", id: "s_hero", headline }] }, DEFAULT_BRAND);

beforeEach(() => {
  for (const t of Object.keys(fake.db.tables)) fake.db.tables[t] = [];
  fake.db.state.missing.clear();
  fake.db.state.failNext.clear();
  as(A);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("errors", () => {
  it.each(["PGRST205", "PGRST202", "42P01", "42883"])("%s means the migrations aren't applied", (code) => {
    expect(isMissing({ code })).toBe(true);
  });
  it("other codes are real errors", () => {
    expect(isMissing({ code: "23505" })).toBe(false);
    expect(isMissing(null)).toBe(false);
  });
});

describe("account", () => {
  it("an empty account has no profile, brand or project and 0 runs", async () => {
    expect(await account.getAccount(db, A)).toEqual({
      profile: null,
      brand: null,
      latestProjectId: null,
      usage: { runs: 0, cap: account.AI_DAILY_CAP },
    });
  });

  it("the cap constant matches the database function", () => {
    expect(account.AI_DAILY_CAP).toBe(15);
    expect(FAKE_CAP).toBe(account.AI_DAILY_CAP);
  });

  it("saves and reads back a profile (upsert, not a second row)", async () => {
    await account.saveProfile(db, A, { kind: "company", companyName: "Acme", website: "acme.com", onboarded: false });
    await account.saveProfile(db, A, { kind: "company", companyName: "Acme", website: "acme.com", onboarded: true });
    expect(fake.db.tables.profiles).toHaveLength(1);
    expect((await account.getAccount(db, A)).profile).toMatchObject({ kind: "company", companyName: "Acme", website: "acme.com", onboarded: true });
  });

  it("normalises a brand read back, so a bad row can't break the editor", async () => {
    fake.db.tables.brands.push({ id: "x", user_id: A, data: { name: "Acme", primaryColor: "not-a-colour" }, updated_at: "t" });
    const { brand } = await account.getAccount(db, A);
    expect(brand?.name).toBe("Acme");
    expect(brand?.primaryColor).toBe(DEFAULT_BRAND.primaryColor);
  });

  it("returns the most recently edited project as latest", async () => {
    const p1 = await projects.createProject(db, A, "One", doc());
    const p2 = await projects.createProject(db, A, "Two", doc());
    expect((await account.getAccount(db, A)).latestProjectId).toBe(p2.id);
    await projects.saveProject(db, p1.id, "One again", doc());
    expect((await account.getAccount(db, A)).latestProjectId).toBe(p1.id);
  });

  it("reports missing tables as DbMissingError", async () => {
    fake.db.state.missing.add("profiles");
    await expect(account.getAccount(db, A)).rejects.toBeInstanceOf(DbMissingError);
  });

  it("reports other failures as DbError", async () => {
    fake.db.state.failNext.set("brands", { code: "57014", message: "timeout" });
    await expect(account.getAccount(db, A)).rejects.toBeInstanceOf(DbError);
  });
});

describe("import", () => {
  const input = () => ({
    profile: { kind: "individual" as const, companyName: null, website: "me.dev", onboarded: true },
    brand: { ...DEFAULT_BRAND, name: "Me" },
    project: { name: "Launch", doc: doc() },
  });

  it("fills an empty account: profile, brand and first project", async () => {
    const r = await account.importLocal(db, input());
    expect(r.imported).toBe(true);
    expect(r.projectId).toBeTruthy();
    const acc = await account.getAccount(db, A);
    expect(acc.profile).toMatchObject({ kind: "individual", website: "me.dev", onboarded: true });
    expect(acc.profile?.importedAt).toBeTruthy();
    expect(acc.brand?.name).toBe("Me");
    expect(acc.latestProjectId).toBe(r.projectId);
  });

  it("runs once: the second time changes nothing", async () => {
    await account.importLocal(db, input());
    expect(await account.importLocal(db, { ...input(), brand: { ...DEFAULT_BRAND, name: "Other" } })).toEqual({ imported: false, projectId: null });
    expect((await account.getAccount(db, A)).brand?.name).toBe("Me");
    expect(fake.db.tables.projects).toHaveLength(1);
  });

  it("never copies into an account that already has data", async () => {
    await projects.createProject(db, A, "Mine", doc());
    expect((await account.importLocal(db, input())).imported).toBe(false);
    expect(fake.db.tables.brands).toHaveLength(0);
  });

  it("marks the import done even with nothing but an empty browser", async () => {
    expect(await account.importLocal(db, { profile: null, brand: null, project: null })).toEqual({ imported: true, projectId: null });
    expect((await account.getAccount(db, A)).profile?.importedAt).toBeTruthy();
  });

  it("treats a race lost to another tab (unique violation) as not imported", async () => {
    fake.db.state.failNext.set("import_account", { code: "23505", message: "duplicate key" });
    expect(await account.importLocal(db, input())).toEqual({ imported: false, projectId: null });
  });
});

describe("projects", () => {
  it("lists newest first, without the emails", async () => {
    await projects.createProject(db, A, "Old", doc());
    await projects.createProject(db, A, "New", doc());
    const list = await projects.listProjects(db);
    expect(list.map((p) => p.name)).toEqual(["New", "Old"]);
    expect(list[0]).not.toHaveProperty("doc");
  });

  it("gets, saves and deletes the caller's own project", async () => {
    const p = await projects.createProject(db, A, "Draft", doc("v1"));
    expect((await projects.getProject(db, p.id))?.doc).toEqual(doc("v1"));
    await projects.saveProject(db, p.id, "Final", doc("v2"));
    expect(await projects.getProject(db, p.id)).toMatchObject({ name: "Final", doc: doc("v2") });
    expect(await projects.deleteProject(db, p.id)).toBe(true);
    expect(await projects.getProject(db, p.id)).toBeNull();
  });

  it("someone else's project looks like it doesn't exist", async () => {
    const p = await projects.createProject(db, A, "A's", doc());
    as(B);
    expect(await projects.getProject(db, p.id)).toBeNull();
    expect(await projects.saveProject(db, p.id, "hacked", doc())).toBeNull();
    expect(await projects.deleteProject(db, p.id)).toBe(false);
    expect(await projects.listProjects(db)).toEqual([]);
    as(A);
    expect(await projects.getProject(db, p.id)).toMatchObject({ name: "A's" });
  });

  it("a non-UUID id is simply not found", async () => {
    expect(await projects.getProject(db, "../etc")).toBeNull();
    expect(await projects.deleteProject(db, "1 or 1=1")).toBe(false);
  });

  it("refuses a 101st project", async () => {
    for (let i = 0; i < 100; i++) await projects.createProject(db, A, `p${i}`, doc());
    await expect(projects.createProject(db, A, "one too many", doc())).rejects.toBeInstanceOf(ProjectLimitError);
  });

  it("cleanDoc keeps an editor email exactly as it is", () => {
    for (const t of TEMPLATES) {
      const d = t.build(DEFAULT_BRAND);
      expect(projects.cleanDoc(d)).toEqual(d);
    }
  });
});

describe("dbFor", () => {
  it("is null without Supabase (preview mode)", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    expect(dbFor(new Request("http://localhost/api/account"))).toBeNull();
  });

  it("forwards a Bearer token to the database, so RLS sees the API caller", () => {
    Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v));
    dbFor(new Request("http://localhost/api/account", { headers: { authorization: "Bearer the.jwt" } }));
    expect(fake.state.headers).toEqual({ Authorization: "Bearer the.jwt" });
    dbFor(new Request("http://localhost/api/account"));
    expect(fake.state.headers).toBeNull();
  });
});

describe("aiCapGate", () => {
  const req = () => new Request("http://localhost:3000/api/generate", { method: "POST" });
  beforeEach(() => {
    Object.entries(SUPABASE_ENV).forEach(([k, v]) => vi.stubEnv(k, v));
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("lets 15 runs through, then answers 429 with when it resets", async () => {
    for (let i = 0; i < 15; i++) expect(await aiCapGate(req())).toBeNull();
    const res = await aiCapGate(req());
    expect(res?.status).toBe(429);
    const body = await res!.json();
    expect(body).toMatchObject({ runs: 15, cap: 15, resetsAt: nextUtcMidnight() });
    expect(body.error).toBe("You've used today's 15 AI runs. More tomorrow (midnight UTC).");
  });

  it("counts each user separately", async () => {
    for (let i = 0; i < 15; i++) await aiCapGate(req());
    as(B);
    expect(await aiCapGate(req())).toBeNull();
  });

  it("no cap in preview mode (no Supabase)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    for (let i = 0; i < 20; i++) expect(await aiCapGate(req())).toBeNull();
  });

  it("migrations not applied: allowed, with a warning", async () => {
    fake.db.state.missing.add("consume_ai_run");
    expect(await aiCapGate(req())).toBeNull();
    expect(console.warn).toHaveBeenCalledWith("[cap] usage table missing: AI run allowed without a cap");
  });

  it("any other database error: 503, so an outage can't switch the cap off", async () => {
    fake.db.state.failNext.set("consume_ai_run", { code: "57014", message: "timeout" });
    expect((await aiCapGate(req()))?.status).toBe(503);
  });

  it("next midnight UTC", () => {
    expect(nextUtcMidnight(new Date("2026-12-28T23:59:00Z"))).toBe("2026-12-29T00:00:00.000Z");
    expect(nextUtcMidnight(new Date("2026-12-31T00:00:00Z"))).toBe("2027-01-01T00:00:00.000Z");
  });
});
