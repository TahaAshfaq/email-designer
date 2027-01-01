# FR-002 plan and tasks

| Task | What | Plan (days) | My estimate | Implemented | Left | Status |
|---|---|---|---|---|---|---|
| A1 | Migrations `0001_account_tables.sql`, `0002_ai_usage.sql` (files only); SQL shown to Taha for approval | 0.5 | 0.5 | 0.5 | 0 | done; SQL approved unchanged (D-029) |
| A2 | Faked database in tests; `src/lib/db/{errors,account,usage}.ts` | 0.5 | 0.5 | 0.5 | 0 | done |
| A3 | Daily cap in `POST /api/generate` (429 before any Anthropic call) | 0.25 | 0.25 | 0.25 | 0 | done |
| A4 | Projects: `src/lib/db/projects.ts`, `/api/projects` and `/api/projects/[id]` | 0.5 | 0.5 | 0.5 | 0 | done |
| A5 | Account routes: `/api/account`, `profile`, `brand`, `import` | 0.5 | 0.5 | 0.5 | 0 | done |
| A6 | Editor and onboarding: load from the database, one-time import, project ids, autosave, 429 message, "Projects" link | 1.0 | 1.0 | 1.0 | 0 | done; real-Supabase browser check waits on B1 |
| A7 | Bare-bones `/projects` page (list, open, new, delete) | 0.25 | 0.25 | 0 | 0.25 | done; real-Supabase browser check waits on B1 |
| A8 | Go-live runbook (apply migrations, advisor, two-account checks), CLAUDE.md | 0.25 | 0.25 | 0 | 0.25 | done |
| A9 | (Cut line, D-024) Copy a profile left from the old preview sign-in | 0.25 | 0.25 | 0 | 0.25 | done; D-038 |
| B1 | (Taha) Apply the approved migrations to Supabase project `emolu` | — | — | — | — | done (checked 2027-01-01 through the Data API: all four tables and both functions exist, closed to anonymous callers) |
| B2 | (Taha) Runbook checks: two accounts, RLS, cap, projects; preview then production | — | — | — | — | in progress: step 1 checks and step 2 advisors done (D-039); next step 3 (runbook: `runbooks/FR-002-GO-LIVE.md`) |
| **Total** | | **4.0** | **4.0** | | | |

**Order:** A1 → A2 → A3 → A4 → A5 (backend), then A6 → A7 (frontend), A8; A9 only if time allows. B1 can happen any time after A1 is approved: the tables are unused until the code ships, and the code falls back to localStorage while they're missing. One task at a time; stop after each and wait for "committed".

**Shipping:** nothing reaches users until this branch is merged to `main`. Safe merge order: B1 (tables exist) → merge → B2 on production. Merging before B1 is also safe (fallback), but the cap is off until the tables exist.

## A1 Migrations
- Files: `supabase/migrations/0001_account_tables.sql`, `supabase/migrations/0002_ai_usage.sql`
- Content (spec §2): `profiles`, `brands`, `projects`; `updated_at` trigger; 100-project trigger; size / type checks; RLS and policies for `authenticated` only; `import_account()` (security invoker); `ai_usage`, `consume_ai_run()` (security definer, cap 15, empty `search_path`), grants and revokes.
- Process: Claude writes the files and shows the full SQL; **nothing is applied** until Taha approves (B1). An applied migration is never edited.
- Done: Taha has approved the SQL; files staged.

## A2 Database layer
- Files: `test/fake-supabase.ts` (in-memory `from()` and `rpc()`), `src/lib/db/errors.ts`, `src/lib/db/account.ts`, `src/lib/db/usage.ts`
- Tests: read an empty account; upsert profile and brand; normalisation on read; missing table → "unavailable"; `consumeAiRun` allowed / refused / unavailable
- Done: tsc, eslint, tests green; no route or UI change yet

## A3 Daily cap on generate
- Files: `src/app/api/generate/route.ts`
- Tests: at the cap → 429 `{error, runs, cap, resetsAt}` and Anthropic never constructed; usage table missing → allowed + warning; other database error → 503; preview mode unchanged
- Done: anonymous still 401 first; signed-in under the cap behaves as today

## A4 Projects API
- Files: `src/lib/db/projects.ts`, `src/app/api/projects/route.ts`, `src/app/api/projects/[id]/route.ts`, `src/lib/auth/routes.ts`
- Tests: list newest first without docs; create (409 at 100); get / save / delete own; another user's id → 404; zod 400s; 401 anonymous; 503 in preview mode; route-list rule test passes
- Done: routes work against the faked database

## A5 Account API
- Files: `src/app/api/account/route.ts`, `src/app/api/account/{profile,brand,import}/route.ts`, `src/lib/auth/routes.ts`
- Tests: GET shape incl. `latestProjectId` and usage; `{available:false}` when tables are missing; import fills an empty account (profile, brand, first project), refuses otherwise, second run is a no-op; bad input rejected; 401 / 503 as above
- Done: backend complete

## A6 Editor and onboarding
- Files: `src/lib/account/{local,client}.ts`, `src/components/studio/Studio.tsx` (+ TopBar), `src/components/studio/Composer.tsx` (429 message), `src/components/onboarding/Onboarding.tsx`, `src/lib/onboarding/profile.ts`
- Behaviour (spec §5): load account → import if empty → database wins; `/app?project=<id>`, plain `/app` opens the latest; new email becomes a project; debounced autosave (about 2 s), retry, `pagehide` save; onboarding steps save profile and brand; "Projects" link; 429 text "You've used today's 15 AI runs. More tomorrow (midnight UTC)."
- Tests: unit tests for `client.ts` (import decision, debounce); browser check locally against the real Supabase project once B1 is done, otherwise against the faked routes; no paid AI runs (generate stubbed in the browser check)
- Done: preview mode (no Supabase) behaves exactly as today; with Supabase, data survives a second browser

## A7 Projects page
- Files: `src/app/projects/page.tsx`, `src/components/projects/Projects.tsx`
- Behaviour: title, "New email", plain list (name or "Untitled", "edited 3 h ago", delete with `confirm()`), empty state; existing styles only
- Tests: browser check (two projects listed newest first, open each, delete one)
- Done: reachable from the editor's "Projects" link

## A8 Runbook and docs
- Files: `docs/platform/runbooks/FR-002-GO-LIVE.md`, `CLAUDE.md`, this tracker, `docs/platform/README.md`
- Runbook: apply migrations (SQL editor or CLI), run Database → Advisors, two-account RLS checks through the Data API, cap check (16th run refused), 101st project refused, import check, rollback
- Done: Taha can go live from the runbook alone

## A9 Old preview profile copy (cut line)
- Files: `src/lib/account/client.ts`, tests
- Behaviour: an onboarded profile whose `user` is a preview id is sent with the import (fields only; the id is replaced)
- Done: or dropped without affecting FR-002's acceptance criteria (D-024)
