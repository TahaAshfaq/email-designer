import "server-only";

/** A PostgREST / Postgres error as supabase-js returns it. */
export interface PgError {
  code?: string;
  message?: string;
  hint?: string | null;
}

/** The FR-002 tables or functions aren't in the database (migrations not applied yet). */
export class DbMissingError extends Error {
  constructor() {
    super("database tables are missing");
  }
}

/** Any other database failure. Its message is for logs only, never for users. */
export class DbError extends Error {
  constructor(public readonly pg: PgError) {
    super(`database error ${pg.code ?? "?"}`);
  }
}

/** A 101st project (D-027): the trigger raises it with hint "project_limit". */
export class ProjectLimitError extends Error {
  constructor() {
    super("project limit reached");
  }
}

// PGRST205: table not in the schema cache; PGRST202: function not found;
// 42P01: undefined table; 42883: undefined function.
const MISSING = new Set(["PGRST205", "PGRST202", "42P01", "42883"]);

export function isMissing(err: PgError | null | undefined): boolean {
  return !!err?.code && MISSING.has(err.code);
}

/** Throws the right error for a failed query; does nothing when there was none. */
export function check(err: PgError | null | undefined): void {
  if (!err) return;
  if (isMissing(err)) throw new DbMissingError();
  if (err.hint === "project_limit") throw new ProjectLimitError();
  throw new DbError(err);
}
