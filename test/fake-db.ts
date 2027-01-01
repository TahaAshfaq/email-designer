import { randomUUID } from "node:crypto";

/**
 * An in-memory stand-in for the FR-002 tables behind supabase-js `from()` / `rpc()`. It mimics
 * what the migrations enforce: row-level security (only rows of `uid` are visible or writable),
 * one profile / brand per user, the 100-project limit, consume_ai_run() and import_account().
 * Only the query shapes our code uses are supported.
 */
type Row = Record<string, unknown>;
type PgError = { code: string; message: string; hint?: string | null };
type Result = { data: unknown; error: PgError | null };

export const FAKE_CAP = 15;

export function makeFakeDb() {
  const tables: Record<string, Row[]> = { profiles: [], brands: [], projects: [], ai_usage: [] };
  const state = {
    /** The signed-in caller, as auth.uid() would see it. */
    uid: null as string | null,
    /** Tables / functions to report as missing (migrations not applied). */
    missing: new Set<string>(),
    /** One-shot errors by table or function name. */
    failNext: new Map<string, PgError>(),
  };
  let clock = Date.UTC(2026, 11, 28, 12, 0, 0);
  const now = () => new Date((clock += 1000)).toISOString();
  const today = () => new Date().toISOString().slice(0, 10);
  const err = (code: string, message: string, hint: string | null = null): PgError => ({ code, message, hint });

  function preflight(name: string, kind: "table" | "function"): PgError | null {
    if (state.missing.has(name)) return kind === "table" ? err("PGRST205", `Could not find the table 'public.${name}'`) : err("PGRST202", `Could not find the function public.${name}`);
    const f = state.failNext.get(name);
    if (f) {
      state.failNext.delete(name);
      return f;
    }
    return null;
  }

  function insertRow(table: string, input: Row): { row: Row } | { error: PgError } {
    const row: Row = { ...input };
    row.user_id ??= state.uid;
    if (!state.uid || row.user_id !== state.uid) return { error: err("42501", `new row violates row-level security policy for table "${table}"`) };
    const mine = tables[table].filter((r) => r.user_id === row.user_id);
    if ((table === "profiles" || table === "brands") && mine.length) return { error: err("23505", "duplicate key value violates unique constraint") };
    if (table === "projects" && mine.length >= 100) return { error: err("23514", "project limit reached", "project_limit") };
    const t = now();
    if (table !== "profiles" && table !== "ai_usage") row.id ??= randomUUID();
    if (table === "projects") row.name ??= "";
    if (table === "profiles") row.onboarded ??= false;
    row.created_at = t;
    row.updated_at = t;
    tables[table].push(row);
    return { row };
  }

  class Query implements PromiseLike<Result> {
    private op: "select" | "insert" | "upsert" | "update" | "delete" = "select";
    private payload: Row | Row[] | null = null;
    private filters: [string, unknown][] = [];
    private orderBy: { col: string; asc: boolean } | null = null;
    private limitN: number | null = null;
    private cols: string | null = null;
    private returning = false;
    private mode: "many" | "single" | "maybe" = "many";

    constructor(private table: string) {}

    select(cols = "*") {
      if (this.op === "select") this.cols = cols;
      else {
        this.returning = true;
        this.cols = cols;
      }
      return this;
    }
    insert(rows: Row | Row[]) {
      this.op = "insert";
      this.payload = rows;
      return this;
    }
    upsert(row: Row) {
      this.op = "upsert";
      this.payload = row;
      return this;
    }
    update(patch: Row) {
      this.op = "update";
      this.payload = patch;
      return this;
    }
    delete() {
      this.op = "delete";
      return this;
    }
    eq(col: string, v: unknown) {
      this.filters.push([col, v]);
      return this;
    }
    order(col: string, o: { ascending?: boolean } = {}) {
      this.orderBy = { col, asc: o.ascending !== false };
      return this;
    }
    limit(n: number) {
      this.limitN = n;
      return this;
    }
    single() {
      this.mode = "single";
      return this;
    }
    maybeSingle() {
      this.mode = "maybe";
      return this;
    }

    private pick(r: Row): Row {
      if (!this.cols || this.cols === "*") return { ...r };
      return Object.fromEntries(this.cols.split(",").map((c) => c.trim()).map((c) => [c, r[c]]));
    }
    private visible(): Row[] {
      return tables[this.table].filter((r) => r.user_id === state.uid && this.filters.every(([c, v]) => r[c] === v));
    }

    private run(): Result {
      const pre = preflight(this.table, "table");
      if (pre) return { data: null, error: pre };
      let rows: Row[] = [];
      if (this.op === "select") {
        rows = this.visible();
        if (this.orderBy) {
          const { col, asc } = this.orderBy;
          rows = [...rows].sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : 1) * (asc ? 1 : -1));
        }
        if (this.limitN != null) rows = rows.slice(0, this.limitN);
      } else if (this.op === "insert") {
        for (const input of Array.isArray(this.payload) ? this.payload : [this.payload!]) {
          const r = insertRow(this.table, input);
          if ("error" in r) return { data: null, error: r.error };
          rows.push(r.row);
        }
      } else if (this.op === "upsert") {
        const input = this.payload as Row;
        const existing = tables[this.table].find((r) => r.user_id === (input.user_id ?? state.uid));
        if (existing) {
          if (existing.user_id !== state.uid) return { data: null, error: err("42501", "row-level security") };
          Object.assign(existing, input, { updated_at: now() });
          rows = [existing];
        } else {
          const r = insertRow(this.table, input);
          if ("error" in r) return { data: null, error: r.error };
          rows = [r.row];
        }
      } else if (this.op === "update") {
        rows = this.visible();
        if ((this.payload as Row).user_id !== undefined && (this.payload as Row).user_id !== state.uid)
          return { data: null, error: err("42501", "row-level security") };
        for (const r of rows) Object.assign(r, this.payload, { updated_at: now() });
      } else {
        rows = this.visible();
        tables[this.table] = tables[this.table].filter((r) => !rows.includes(r));
      }
      const out = this.op === "select" || this.returning ? rows.map((r) => this.pick(r)) : null;
      if (this.mode === "many") return { data: out, error: null };
      const list = out ?? [];
      if (list.length > 1) return { data: null, error: err("PGRST116", "multiple rows") };
      if (!list.length) return this.mode === "maybe" ? { data: null, error: null } : { data: null, error: err("PGRST116", "no rows") };
      return { data: list[0], error: null };
    }

    then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
      return Promise.resolve()
        .then(() => this.run())
        .then(ok, bad);
    }
  }

  const from = (table: string) => new Query(table);

  async function rpc(name: string, args: Row = {}): Promise<Result> {
    const pre = preflight(name, "function");
    if (pre) return { data: null, error: pre };
    const uid = state.uid;
    if (name === "consume_ai_run") {
      if (state.missing.has("ai_usage")) return { data: null, error: err("42P01", 'relation "public.ai_usage" does not exist') };
      if (!uid) return { data: null, error: err("42501", "not signed in") };
      let row = tables.ai_usage.find((r) => r.user_id === uid && r.day === today());
      if (!row) {
        row = { user_id: uid, day: today(), runs: 1 };
        tables.ai_usage.push(row);
        return { data: [{ allowed: true, runs: 1, cap: FAKE_CAP }], error: null };
      }
      if ((row.runs as number) < FAKE_CAP) {
        row.runs = (row.runs as number) + 1;
        return { data: [{ allowed: true, runs: row.runs, cap: FAKE_CAP }], error: null };
      }
      return { data: [{ allowed: false, runs: row.runs, cap: FAKE_CAP }], error: null };
    }
    if (name === "import_account") {
      if (!uid) return { data: null, error: err("42501", "not signed in") };
      const has = (t: string) => tables[t].some((r) => r.user_id === uid);
      if (has("profiles") || has("brands") || has("projects")) return { data: { imported: false }, error: null };
      const obj = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);
      const p = obj(args.p_profile) ? args.p_profile : null;
      const prof = insertRow("profiles", {
        kind: p?.kind ?? null,
        company_name: p?.companyName ?? null,
        website: p?.website ?? null,
        onboarded: p?.onboarded === true,
        imported_at: now(),
      });
      if ("error" in prof) return { data: null, error: prof.error };
      if (obj(args.p_brand)) insertRow("brands", { data: args.p_brand });
      let projectId: unknown = null;
      const pr = obj(args.p_project) ? args.p_project : null;
      if (pr && obj(pr.doc)) {
        const r = insertRow("projects", { name: pr.name ?? "", doc: pr.doc });
        if ("row" in r) projectId = r.row.id;
      }
      return { data: { imported: true, project_id: projectId }, error: null };
    }
    return { data: null, error: err("PGRST202", `Could not find the function public.${name}`) };
  }

  return { tables, state, from, rpc };
}

export type FakeDb = ReturnType<typeof makeFakeDb>;
