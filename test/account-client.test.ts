import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Account, createProject, createSaver, deleteProject, editedAgo, getProject, importPlan, isEmptyAccount, isLegacyUserId, listProjects, loadAccount, syncAccount,
} from "@/lib/account/client";
import { LS_BRAND, LS_DOC, LS_NAME, LS_PROFILE, LS_PROJECT, LS_UNSAVED, type LocalData, readLocal } from "@/lib/account/local";
import { DEFAULT_BRAND } from "@/lib/email/defaults";

// ---------- fakes: localStorage and fetch ----------

class MemoryStorage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}

type Call = { url: string; method: string; body: unknown; keepalive?: boolean };
let storage: MemoryStorage;
let calls: Call[];
let routes: Record<string, (c: Call) => Response | Promise<Response>>;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  storage = new MemoryStorage();
  calls = [];
  routes = {};
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const c: Call = { url, method: init.method ?? "GET", body: init.body ? JSON.parse(String(init.body)) : undefined, keepalive: init.keepalive };
    calls.push(c);
    const h = routes[`${c.method} ${url}`];
    if (!h) throw new Error(`unexpected fetch ${c.method} ${url}`);
    return h(c);
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

const SUB = "11111111-1111-4111-8111-111111111111";
const emptyAccount: Account = { available: true, profile: null, brand: null, latestProjectId: null, usage: { runs: 0, cap: 15 } };
const localProfile = { user: SUB, kind: "company" as const, companyName: "Northwind", website: "https://northwind.test", onboarded: true };
const aDoc = { theme: {}, sections: [{ id: "s_hero", type: "hero", headline: "Hi" }] };
const local = (over: Partial<LocalData> = {}): LocalData => ({ profile: null, brand: null, doc: null, name: "", projectId: null, ...over });

// ---------- import decision ----------

describe("importPlan", () => {
  it("copies profile, brand and email into an empty account", () => {
    const plan = importPlan(emptyAccount, local({ profile: localProfile, brand: { name: "N" }, doc: aDoc, name: "Launch" }), SUB);
    expect(plan).toEqual({
      profile: { kind: "company", companyName: "Northwind", website: "https://northwind.test", onboarded: true },
      brand: { name: "N" },
      project: { name: "Launch", doc: aDoc },
    });
  });

  it("does nothing when the account has anything", () => {
    const l = local({ profile: localProfile, brand: { name: "N" }, doc: aDoc });
    expect(importPlan({ ...emptyAccount, brand: DEFAULT_BRAND }, l, SUB)).toBeNull();
    expect(importPlan({ ...emptyAccount, latestProjectId: "p" }, l, SUB)).toBeNull();
    expect(importPlan({ ...emptyAccount, profile: { kind: null, companyName: null, website: null, onboarded: false, importedAt: null } }, l, SUB)).toBeNull();
    expect(importPlan({ available: false }, l, SUB)).toBeNull();
  });

  it("does nothing when this browser has nothing", () => {
    expect(importPlan(emptyAccount, local(), SUB)).toBeNull();
  });

  it("leaves behind a profile of another account", () => {
    const other = "22222222-2222-4222-8222-222222222222";
    const plan = importPlan(emptyAccount, local({ profile: { ...localProfile, user: other }, brand: { name: "N" } }), SUB);
    expect(plan).toEqual({ profile: null, brand: { name: "N" }, project: null });
    expect(importPlan(emptyAccount, local({ profile: { ...localProfile, user: other } }), SUB)).toBeNull();
    expect(importPlan(emptyAccount, local({ profile: { ...localProfile, user: "preview-abc" } }), SUB)).toBeNull();
  });

  it("copies a finished onboarding left by the old preview or Google sign-in, without its id (A9, D-024)", () => {
    const fields = { kind: "company", companyName: "Northwind", website: "https://northwind.test", onboarded: true };
    for (const user of ["preview", "google:1234567890"]) {
      expect(importPlan(emptyAccount, local({ profile: { ...localProfile, user } }), SUB)).toEqual({ profile: fields, brand: null, project: null });
    }
  });

  it("leaves behind an unfinished onboarding from an old sign-in", () => {
    const plan = importPlan(emptyAccount, local({ profile: { ...localProfile, user: "preview", onboarded: false }, brand: { name: "N" } }), SUB);
    expect(plan?.profile).toBeNull();
  });

  it("isLegacyUserId", () => {
    expect(isLegacyUserId("preview")).toBe(true);
    expect(isLegacyUserId("google:42")).toBe(true);
    expect(isLegacyUserId(SUB)).toBe(false);
    expect(isLegacyUserId("preview-abc")).toBe(false);
    expect(isLegacyUserId(null)).toBe(false);
  });

  it("isEmptyAccount", () => {
    expect(isEmptyAccount(emptyAccount)).toBe(true);
    expect(isEmptyAccount({ available: false })).toBe(false);
  });
});

// ---------- loading and syncing ----------

describe("loadAccount", () => {
  it("is unavailable on 503, 401, a network error or {available:false}", async () => {
    routes["GET /api/account"] = () => json({ available: false }, 503);
    expect(await loadAccount()).toEqual({ available: false });
    routes["GET /api/account"] = () => json({ error: "x" }, 401);
    expect(await loadAccount()).toEqual({ available: false });
    routes["GET /api/account"] = () => json({ available: false });
    expect(await loadAccount()).toEqual({ available: false });
    routes["GET /api/account"] = () => { throw new TypeError("offline"); };
    expect(await loadAccount()).toEqual({ available: false });
  });

  it("normalises the brand it gets back", async () => {
    routes["GET /api/account"] = () => json({ available: true, profile: null, brand: { name: "N" }, latestProjectId: null, usage: { runs: 3, cap: 15 } });
    const a = await loadAccount();
    expect(a.available && a.brand?.name).toBe("N");
    expect(a.available && a.brand?.primaryColor).toBe(DEFAULT_BRAND.primaryColor);
  });
});

describe("syncAccount", () => {
  it("preview mode: no request, onboarded from this browser", async () => {
    storage.setItem(LS_PROFILE, JSON.stringify(localProfile));
    const s = await syncAccount(SUB, { preview: true });
    expect(calls).toHaveLength(0);
    expect(s).toMatchObject({ account: { available: false }, onboarded: true, imported: false });
  });

  it("no database: falls back to this browser's profile, as before FR-002", async () => {
    routes["GET /api/account"] = () => json({ available: false }, 503);
    storage.setItem(LS_PROFILE, JSON.stringify({ ...localProfile, user: "someone-else" }));
    const s = await syncAccount(SUB);
    expect(s.onboarded).toBe(false);
    expect(calls.map((c) => c.url)).toEqual(["/api/account"]);
  });

  it("empty account + data here → imports once, reloads, caches the account", async () => {
    storage.setItem(LS_PROFILE, JSON.stringify(localProfile));
    storage.setItem(LS_BRAND, JSON.stringify({ name: "Northwind" }));
    storage.setItem(LS_DOC, JSON.stringify(aDoc));
    storage.setItem(LS_NAME, "Launch");
    let imported = false;
    routes["GET /api/account"] = () => json(imported
      ? { available: true, profile: { kind: "company", companyName: "Northwind", website: null, onboarded: true, importedAt: "2027-01-01T00:00:00Z" }, brand: { name: "Northwind" }, latestProjectId: "p1", usage: { runs: 0, cap: 15 } }
      : emptyAccount);
    routes["POST /api/account/import"] = () => { imported = true; return json({ imported: true, projectId: "p1" }); };

    const s = await syncAccount(SUB);
    expect(s).toMatchObject({ imported: true, importedProjectId: "p1", onboarded: true });
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual(["GET /api/account", "POST /api/account/import", "GET /api/account"]);
    expect(calls[1]!.body).toMatchObject({ project: { name: "Launch", doc: aDoc }, brand: { name: "Northwind" } });
    // The database's profile is now the local one (website came back null).
    expect(JSON.parse(storage.getItem(LS_PROFILE)!)).toEqual({ user: SUB, kind: "company", companyName: "Northwind", website: null, onboarded: true });
  });

  it("imports the snapshot it is given, even if the cache changed since (editor starting a new email)", async () => {
    routes["GET /api/account"] = () => json(emptyAccount);
    routes["POST /api/account/import"] = () => json({ imported: true, projectId: "p1" });
    const snapshot = local({ profile: localProfile, doc: aDoc, name: "Kept" });
    // The cache is already empty by the time the sync runs.
    const s = await syncAccount(SUB, { local: snapshot });
    expect(s.importedProjectId).toBe("p1");
    expect(calls[1]!.body).toMatchObject({ project: { name: "Kept", doc: aDoc } });
  });

  it("old preview profile: imported, onboarded, cached under the new id (A9)", async () => {
    storage.setItem(LS_PROFILE, JSON.stringify({ ...localProfile, user: "preview" }));
    let imported = false;
    routes["GET /api/account"] = () => json(imported
      ? { available: true, profile: { kind: "company", companyName: "Northwind", website: "https://northwind.test", onboarded: true, importedAt: "2027-01-01T00:00:00Z" }, brand: null, latestProjectId: null, usage: { runs: 0, cap: 15 } }
      : emptyAccount);
    routes["POST /api/account/import"] = () => { imported = true; return json({ imported: true, projectId: null }); };
    const s = await syncAccount(SUB);
    expect(s).toMatchObject({ imported: true, onboarded: true });
    expect(calls[1]!.body).toMatchObject({ profile: { kind: "company", companyName: "Northwind", onboarded: true } });
    expect(JSON.stringify(calls[1]!.body)).not.toContain("preview");
    expect(JSON.parse(storage.getItem(LS_PROFILE)!).user).toBe(SUB);
  });

  it("import refused (another tab got there first) → no toast", async () => {
    storage.setItem(LS_BRAND, JSON.stringify({ name: "N" }));
    routes["GET /api/account"] = () => json(emptyAccount);
    routes["POST /api/account/import"] = () => json({ imported: false, projectId: null });
    const s = await syncAccount(SUB);
    expect(s.imported).toBe(false);
    expect(calls.filter((c) => c.url === "/api/account")).toHaveLength(1);
  });

  it("the database wins over this browser", async () => {
    storage.setItem(LS_PROFILE, JSON.stringify({ ...localProfile, companyName: "Old name" }));
    storage.setItem(LS_BRAND, JSON.stringify({ name: "Old brand" }));
    routes["GET /api/account"] = () => json({
      available: true, profile: { kind: "individual", companyName: null, website: null, onboarded: true, importedAt: null },
      brand: { name: "New brand" }, latestProjectId: null, usage: { runs: 0, cap: 15 },
    });
    const s = await syncAccount(SUB);
    expect(s.onboarded).toBe(true);
    expect(JSON.parse(storage.getItem(LS_PROFILE)!)).toMatchObject({ user: SUB, kind: "individual", companyName: null });
    expect(JSON.parse(storage.getItem(LS_BRAND)!).name).toBe("New brand");
  });

  it("onboarded here but the account missed it → sends the profile again", async () => {
    storage.setItem(LS_PROFILE, JSON.stringify(localProfile));
    routes["GET /api/account"] = () => json({
      available: true, profile: { kind: "company", companyName: "Northwind", website: null, onboarded: false, importedAt: null },
      brand: null, latestProjectId: null, usage: { runs: 0, cap: 15 },
    });
    routes["PUT /api/account/profile"] = () => json({ ok: true });
    const s = await syncAccount(SUB);
    expect(s.onboarded).toBe(true);
    expect(calls.at(-1)).toMatchObject({ method: "PUT", body: { kind: "company", companyName: "Northwind", onboarded: true } });
  });

  it("not onboarded anywhere → onboarded false, nothing sent", async () => {
    routes["GET /api/account"] = () => json(emptyAccount);
    const s = await syncAccount(SUB);
    expect(s.onboarded).toBe(false);
    expect(calls).toHaveLength(1);
  });
});

describe("readLocal", () => {
  it("reads the cache and ignores junk", () => {
    storage.setItem(LS_BRAND, "not json");
    storage.setItem(LS_DOC, JSON.stringify([1, 2]));
    storage.setItem(LS_PROJECT, "p9");
    expect(readLocal()).toEqual({ profile: null, brand: null, doc: null, name: "", projectId: "p9" });
  });
});

// ---------- projects ----------

describe("project calls", () => {
  it("createProject reports the 100-project limit", async () => {
    routes["POST /api/projects"] = () => json({ error: "You've reached 100 projects. Delete one to make room." }, 409);
    expect(await createProject("x", aDoc as never)).toEqual({ ok: false, limit: true, error: "You've reached 100 projects. Delete one to make room." });
  });

  it("getProject: 404 → null, 503 → error", async () => {
    routes["GET /api/projects/p1"] = () => json({ error: "Project not found." }, 404);
    expect(await getProject("p1")).toBeNull();
    routes["GET /api/projects/p1"] = () => json({}, 503);
    expect(await getProject("p1")).toBe("error");
  });
});

// ---------- autosave ----------

describe("createSaver", () => {
  beforeEach(() => { vi.useFakeTimers(); });

  it("debounces: one save, about 2 s after the last change, with the newest value", async () => {
    const save = vi.fn(async () => true);
    const s = createSaver<number>({ save });
    s.schedule(1);
    await vi.advanceTimersByTimeAsync(1500);
    s.schedule(2);
    await vi.advanceTimersByTimeAsync(1999);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(2, { keepalive: false });
    expect(s.status).toBe("saved");
  });

  it("retries with backoff and says so after three failures", async () => {
    const statuses: string[] = [];
    let ok = false;
    const save = vi.fn(async () => ok);
    const s = createSaver<number>({ save, onStatus: (x) => statuses.push(x) });
    s.schedule(1);
    await vi.advanceTimersByTimeAsync(2000); // 1st try fails
    expect(save).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000); // retry after 2 s
    expect(save).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(3999); // next after 4 s
    expect(save).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(save).toHaveBeenCalledTimes(3);
    expect(s.status).toBe("failing");
    ok = true;
    await vi.advanceTimersByTimeAsync(8000);
    expect(save).toHaveBeenCalledTimes(4);
    expect(s.status).toBe("saved");
    expect(statuses).toEqual(["pending", "saving", "pending", "saving", "pending", "saving", "failing", "saving", "saved"]);
  });

  it("a newer change replaces a failed value instead of retrying the old one", async () => {
    let ok = false;
    const save = vi.fn(async () => ok);
    const s = createSaver<number>({ save });
    s.schedule(1);
    await vi.advanceTimersByTimeAsync(2000);
    s.schedule(2);
    ok = true;
    await vi.advanceTimersByTimeAsync(2000);
    expect(save.mock.calls.map((c) => (c as unknown[])[0])).toEqual([1, 2]);
  });

  it("one request at a time; a change during a save goes next", async () => {
    let release!: () => void;
    const save = vi.fn((v: number) => (v === 1 ? new Promise<boolean>((r) => { release = () => r(true); }) : Promise.resolve(true)));
    const s = createSaver<number>({ save });
    s.schedule(1);
    await vi.advanceTimersByTimeAsync(2000);
    s.schedule(2);
    await vi.advanceTimersByTimeAsync(2000);
    expect(save).toHaveBeenCalledTimes(1); // still waiting on the first
    release();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(2000);
    expect(save.mock.calls.map((c) => c[0])).toEqual([1, 2]);
  });

  it("flush(true) sends at once with keepalive (pagehide)", async () => {
    const save = vi.fn(async () => true);
    const s = createSaver<number>({ save });
    s.schedule(7);
    await s.flush(true);
    expect(save).toHaveBeenCalledWith(7, { keepalive: true });
    await vi.advanceTimersByTimeAsync(5000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("flush with nothing pending does nothing; cancel drops the pending value", async () => {
    const save = vi.fn(async () => true);
    const s = createSaver<number>({ save });
    await s.flush(true);
    s.schedule(1);
    s.cancel();
    await vi.advanceTimersByTimeAsync(5000);
    expect(save).not.toHaveBeenCalled();
    expect(s.status).toBe("idle");
  });

  it("a throwing save counts as a failure", async () => {
    const save = vi.fn(async () => { throw new Error("offline"); });
    const s = createSaver<number>({ save, failAfter: 1 });
    s.schedule(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(s.status).toBe("failing");
    expect(s.hasPending).toBe(true);
  });
});

// ---------- projects page (A7) ----------

describe("listProjects", () => {
  it("returns the list as the server sends it", async () => {
    const projects = [{ id: "b", name: "Newer", updatedAt: "2027-01-01T10:00:00Z" }, { id: "a", name: "", updatedAt: "2026-12-31T10:00:00Z" }];
    routes["GET /api/projects"] = () => json({ projects });
    expect(await listProjects()).toEqual(projects);
  });
  it("is an error on a failed response, a bad body or a network error", async () => {
    routes["GET /api/projects"] = () => json({ error: "x" }, 503);
    expect(await listProjects()).toBe("error");
    routes["GET /api/projects"] = () => json({ nope: true });
    expect(await listProjects()).toBe("error");
    routes["GET /api/projects"] = () => { throw new TypeError("offline"); };
    expect(await listProjects()).toBe("error");
  });
});

describe("deleteProject", () => {
  it("deletes and clears this browser's copy when it is that project", async () => {
    routes["DELETE /api/projects/p1"] = () => json({ ok: true });
    storage.setItem(LS_PROJECT, "p1"); storage.setItem(LS_DOC, "{}"); storage.setItem(LS_NAME, "Old"); storage.setItem(LS_UNSAVED, "p1");
    expect(await deleteProject("p1")).toBe(true);
    expect([LS_PROJECT, LS_DOC, LS_NAME, LS_UNSAVED].map((k) => storage.getItem(k))).toEqual([null, null, null, null]);
  });
  it("leaves the cache alone for another project", async () => {
    routes["DELETE /api/projects/p2"] = () => json({ ok: true });
    storage.setItem(LS_PROJECT, "p1"); storage.setItem(LS_DOC, "{}");
    expect(await deleteProject("p2")).toBe(true);
    expect(storage.getItem(LS_PROJECT)).toBe("p1");
    expect(storage.getItem(LS_DOC)).toBe("{}");
  });
  it("treats 404 as already gone, and failures as not deleted (cache kept)", async () => {
    routes["DELETE /api/projects/gone"] = () => json({ error: "Project not found." }, 404);
    expect(await deleteProject("gone")).toBe(true);
    routes["DELETE /api/projects/p1"] = () => json({ error: "x" }, 503);
    storage.setItem(LS_PROJECT, "p1");
    expect(await deleteProject("p1")).toBe(false);
    expect(storage.getItem(LS_PROJECT)).toBe("p1");
  });
});

describe("editedAgo", () => {
  const now = Date.parse("2027-01-10T12:00:00Z");
  const ago = (ms: number) => new Date(now - ms).toISOString();
  it("reads like the spec", () => {
    expect(editedAgo(ago(20_000), now)).toBe("edited just now");
    expect(editedAgo(ago(5 * 60_000), now)).toBe("edited 5 min ago");
    expect(editedAgo(ago(3 * 3_600_000 + 60_000), now)).toBe("edited 3 h ago");
    expect(editedAgo(ago(26 * 3_600_000), now)).toBe("edited 1 day ago");
    expect(editedAgo(ago(3 * 86_400_000), now)).toBe("edited 3 days ago");
    expect(editedAgo(ago(30 * 86_400_000), now)).toMatch(/^edited .*2026/);
  });
  it("handles clock skew and junk", () => {
    expect(editedAgo(new Date(now + 60_000).toISOString(), now)).toBe("edited just now");
    expect(editedAgo("not a date", now)).toBe("");
  });
});
