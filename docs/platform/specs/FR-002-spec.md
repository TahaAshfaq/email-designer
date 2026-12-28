# FR-002 spec: Supabase database and projects

## 1. Approach
- Postgres tables in `public`, created by SQL migrations kept in `supabase/migrations/`. Claude writes them and shows the SQL; Taha applies them. An applied migration is never edited; changes come as a new migration.
- **Every query runs as the signed-in user.** Route handlers already build a per-request Supabase client carrying the user's JWT (`createRequestSupabase`, D-012), so Postgres sees `auth.uid()` and row-level security (RLS) applies. No secret / service-role key anywhere.
- RLS is the real gate, not our routes. The publishable key is public and Supabase's Data API is on, so anyone with a valid session can query these tables directly. Policies must stand on their own: each user sees and changes only rows where `user_id = auth.uid()`.
- The browser keeps no Supabase client (D-016). It talks to our own `/api/account/*` and `/api/projects/*` routes, which validate input with zod before writing.
- localStorage stays as a cache of the open project, brand and profile: written first, so the editor stays instant and keeps working offline or when the database is unavailable.

## 2. Data model
All tables: RLS on, `created_at` / `updated_at` (`timestamptz default now()`, `updated_at` kept by a trigger), `user_id uuid not null references auth.users(id) on delete cascade`.

| Table | Columns | Notes |
|---|---|---|
| `profiles` | `user_id` (PK), `kind` text check in (`company`,`individual`) or null, `company_name` text, `website` text, `onboarded` bool default false, `imported_at` timestamptz null | One row per user. `imported_at` set when browser data was copied in |
| `brands` | `id` uuid PK, `user_id`, `data` jsonb (a `Brand`) | `unique (user_id)` for now (O-3); drop it when several brands arrive |
| `projects` | `id` uuid PK, `user_id`, `name` text default '', `doc` jsonb (an `EmailDoc`) | Many per user, max 100 (O-6). Index on (`user_id`, `updated_at desc`) for the list. Later fields come by migration |
| `ai_usage` | `user_id`, `day` date, `runs` int default 0; PK (`user_id`, `day`) | Written only by `consume_ai_run()` |

**Policies**
- `profiles`, `brands`, `projects`: select / insert / update / delete for `authenticated` where `user_id = (select auth.uid())`; insert and update also `with check` the same. Nothing for `anon`.
- `ai_usage`: select own rows only. No insert, update or delete policy, so a user can't reset their count.

**Guards against direct writes** (users can bypass our zod by calling the Data API)
- Size checks: `pg_column_size(data) < 64 kB` on brands, `pg_column_size(doc) < 512 kB` and `length(name) <= 200` on projects.
- `jsonb_typeof(...) = 'object'` checks.
- Project limit: a `before insert` trigger refuses a 101st project for the same user (O-6), with error hint `project_limit` (the route maps it to 409). An advisory lock stops two inserts racing past the count.
- Everything read back goes through `normalizeBrand` / `normalizeDoc` (existing) before use, so a malformed row can't crash the editor.

**Daily cap function**
`public.consume_ai_run() returns table (allowed bool, runs int, cap int)`, `security definer`, `set search_path = ''`:
- Upserts today's (UTC) row for `auth.uid()` and increments `runs` atomically, only while `runs < cap`.
- The cap is a constant inside the function: **15** (O-1, D-021). It is **not** a parameter: a user could call the function directly and pass their own cap. Changing it means a new migration.
- `revoke execute ... from public, anon; grant execute ... to authenticated`.
- A run counts when it starts. A failed Anthropic call still uses one run; simpler and abuse-proof, and failures are rare.

**Import function**
`public.import_account(p_profile jsonb, p_brand jsonb, p_project jsonb) returns jsonb`, `security invoker` (RLS still applies), `set search_path = ''`. In one transaction: if `auth.uid()` has no profile, brand or project row, insert the profile row (always, with `imported_at = now()`, so it marks the import as done), the brand and the project (their first), and return `{"imported": true, "project_id": <uuid or null>}`; otherwise return `{"imported": false}` and change nothing. A Postgres function because the Data API can't run several writes as one transaction, and two tabs importing at once must not both succeed (the `profiles` primary key stops the second).

**Migrations**
- `0001_account_tables.sql`: profiles, brands, projects, `updated_at` trigger, project-limit trigger, RLS and policies, `import_account()`.
- `0002_ai_usage.sql`: `ai_usage`, `consume_ai_run()`, grants.

## 3. Modules
```
supabase/migrations/        0001_account_tables.sql, 0002_ai_usage.sql
src/lib/db/
  account.ts      server: getAccount, saveProfile, saveBrand, importLocal (take the request client)
  projects.ts     server: listProjects, getProject, createProject, saveProject, deleteProject
  usage.ts        server: consumeAiRun(req) → { allowed, runs, cap } | "unavailable"
  errors.ts       isMissingTable(err) (PostgREST PGRST205 / Postgres 42P01) → "unavailable"
src/lib/account/
  client.ts       browser: loadAccount(), importIfNeeded(), project calls, saveSoon() (debounced autosave)
  local.ts        browser: read/write the aed.* keys (moved from Studio / profile.ts, same keys) + aed.project.v1 (open project id)
src/app/projects/page.tsx          the projects page (server shell)
src/components/projects/Projects.tsx  client list
```
Zod schemas for request bodies reuse `Brand` and `EmailDoc` from `src/lib/email/schema.ts`. No generated Supabase types; the tables are small and the zod schemas are the source of truth.

## 4. API
All new routes are **protected** (`requireUser` first) and listed in `src/lib/auth/routes.ts`. They need Supabase; in preview mode they return 503 and the browser stays on localStorage.

| Route | Method | Behaviour |
|---|---|---|
| `/api/account` | GET | `{ available: true, profile, brand, latestProjectId, usage: {runs, cap} }`. Tables missing → `{ available: false }` (200) |
| `/api/account/profile` | PUT | Upsert own profile `{kind, companyName, website, onboarded}` |
| `/api/account/brand` | PUT | Upsert own brand `{brand}` (validated, normalised) |
| `/api/account/import` | POST | `{profile?, brand?, project?: {name, doc}}` from localStorage, validated and normalised. Calls `import_account(...)`. Returns `{ imported: bool, projectId }`. Running it twice does nothing the second time |
| `/api/projects` | GET | Own projects, newest first: `[{id, name, updatedAt}]` (no docs, so the list stays light) |
| `/api/projects` | POST | Create `{name, doc}` → `{id}`. 409 at the 100-project limit |
| `/api/projects/[id]` | GET | `{id, name, doc, updatedAt}`; 404 if not found or not theirs (RLS makes the two look the same) |
| `/api/projects/[id]` | PUT | Save `{name, doc}` (validated, normalised) |
| `/api/projects/[id]` | DELETE | Delete own project (O-6) |
| `/api/generate` | POST | After `requireUser`: `consumeAiRun`. Not allowed → 429 `{error, runs, cap, resetsAt}` before any Anthropic call |

**When the database is unavailable**
- Account and project routes: `{ available: false }` or 503; the browser carries on with localStorage.
- Generate cap: if the usage table is **missing** (migrations not applied yet), allow the run and log a warning; any **other** database error → 503 "Please try again", so an outage can't turn the cap off.

Import is server-checked ("account empty"), not trusted from the browser: the browser can only fill an empty account, never overwrite one.

## 5. Frontend
**Load (Studio and Onboarding):** after `fetchMe`, call `GET /api/account`.
- `available: false` → today's behaviour (localStorage, `profile.user === me.user.sub` check).
- Account empty and localStorage has data → `POST /api/account/import`, then reload; toast "We brought over your brand and email from this browser" (O-2). The local profile is sent when `profile.user` matches the signed-in user; a profile from the old preview sign-in (different id) is sent only if O-5 is built.
- Otherwise the database wins: write its profile and brand into localStorage; the onboarded check uses the database profile.

**Editor (`/app`)**
- `/app?project=<id>` opens that project (GET, then cache in localStorage). Plain `/app` opens `latestProjectId` (O-7); none → the start chooser, as today. `?start=…` keeps working.
- The first time a new email gets a doc (generate, paste or template), POST creates the project and the URL becomes `?project=<id>` (`history.replaceState`).
- Existing localStorage effects stay; a debounced `saveSoon()` (about 2 s after the last change) PUTs the project (name + doc) and, separately, the brand when it changes. Failed saves retry with backoff and show a small "Not saved yet" hint after repeated failures; editing is never blocked. Save on `pagehide` with `keepalive`.
- Top bar: a "Projects" link to `/projects`.
- 429 from generate: a message in the composer, "You've used today's 15 AI runs. More tomorrow (midnight UTC)."

**Projects page (`/projects`), deliberately minimal**
- Same signed-in / onboarded checks as the editor.
- Title "Projects", a "New email" button (→ `/app?start=…` chooser), and a plain list: name or "Untitled", "edited 3 h ago", a delete icon with `confirm()`. Click a row → `/app?project=<id>`.
- Empty state: "No emails yet" + "New email". Existing landing / editor styles; no thumbnails, search or sorting.
- Without Supabase (preview mode): shows the one email in this browser, if any.

`/reset`: unchanged.

## 6. Security
- RLS on every table; policies use `(select auth.uid())`. No `anon` access.
- No service-role key in the app or in Vercel.
- `consume_ai_run` is `security definer` with an empty `search_path`, fully qualified names, and the cap hard-coded.
- Size, type and count limits in the database; zod in the routes; normalisation on read.
- Project ids are UUIDs, and a project that isn't yours is a plain 404.
- Import can only fill an empty account.
- Supabase's security advisor (Database → Advisors) must show no RLS warnings before go-live.

## 7. Audit and logging
- `console.warn` on database fallbacks (`[db] unavailable: <route>`) and on cap hits (`[cap] 429 <user id prefix>`); no JSON bodies or tokens logged.
- `ai_usage` doubles as a per-user usage history.

## 8. Test plan (Vitest, faked Supabase, no network)
- `test/fake-supabase.ts` gains a small in-memory `from(table)` (select / insert / upsert / update / delete / eq / order / single) and `rpc("consume_ai_run" | "import_account")`.
- `account.ts`: read empty account; upsert profile and brand; normalisation on read; missing table → "unavailable".
- `projects.ts` and routes: list newest first without docs; create; get / save / delete own; another user's id → 404; 409 at the limit; zod 400s.
- Import: copies into an empty account (profile, brand, first project); refuses when any row exists; second run is a no-op; bad brand / doc rejected; preview-id profile not sent unless O-5.
- All new routes: 401 anonymous; 503 in preview mode; route-list rule test covers them.
- Generate: 429 at the cap and Anthropic never constructed; missing usage table → allowed + warning; other db error → 503.
- Browser (Playwright, local): existing localStorage → import → database has it; create two projects, see both on `/projects`, open each, delete one; second browser loads the latest project; autosave after editing.
- **RLS (Taha, Part B, runbook):** two accounts; with A's session, try selecting / updating / deleting B's rows through the Data API → nothing returned / refused; try updating own `ai_usage` → refused; call `consume_ai_run` 16 times → the 16th is not allowed; insert a 101st project → refused.

## 9. Cut line
Drop first: O-5 (copying the old preview profile) → `pagehide` save → retry backoff (plain retry on the next change) → import toast → delete on the projects page.
The daily cap, RLS, projects list / open / new and the one-time import are not cut.

## 10. Open items
None: O-1 … O-7 answered (D-021 … D-028).
