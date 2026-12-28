# FR-002: Supabase database and projects

## 1. Goal
A signed-in user's profile, brand and emails live in Supabase Postgres instead of only in one browser's localStorage, so they follow the account across browsers and devices. Every email is a **project** the user can go back to from a simple **projects page**. Data already in the browser is copied in automatically the first time. Each user gets a daily cap on AI runs, so one account can't run up the Anthropic bill. This is also what FR-003 (API / MCP) needs: an API client can't read localStorage.

## 2. In scope / out of scope
- **In:** tables for profiles, brands and projects, with row-level security (each user reads and writes only their own rows); migrations kept in the repo; server routes to read and save them; a bare-bones projects page (list, open, new, delete); autosave of the open project; automatic one-time copy of existing browser data; a per-user daily cap on AI runs (generate and edit), enforced in the database; tests with a faked database; a go-live runbook.
- **Out (later):** a designed dashboard (thumbnails, search, folders, sorting, sharing; UI/UX is still being designed, so this FR ships the plainest list that works); several brands; versions / undo history across sessions; share links; caps on brand/extract, company/lookup and uploads; moving uploads to Supabase Storage; account deletion and data export; admin views; paid plans.

## 3. Users and flows
1. **New user:** signs in → onboarding as today → each step saves to the database → starts an email from the start chooser → that email becomes their first project.
2. **Projects page (`/projects`):** lists the user's projects, newest first (name or "Untitled", last edited). Click one → opens it in the editor. "New email" → the editor's start chooser. Delete with a confirm (O-6). Reached from a "Projects" link in the editor's top bar.
3. **Editor:** opens a project by id (`/app?project=<id>`). Plain `/app` opens the most recently edited project, as today (O-7). Changes save to localStorage at once and to the database a moment after the user stops; a failed save retries and never blocks editing.
4. **Second device:** signs in → profile, brand and projects load from the database → straight to the editor with the latest project.
5. **Existing tester, first visit after FR-002:** signs in → the app sees an empty account and data in this browser → copies their onboarding profile, brand, the current email (as the first project) and project name to the database → carries on without losing work or redoing onboarding. A profile left from the old preview sign-in (a different user id) is copied only as a nice-to-have (O-5); without it, that tester redoes onboarding once, as D-008 already said.
6. **Daily cap reached:** generate or edit returns 429 → the editor says runs reset tomorrow; nothing is charged.
7. **`/reset`:** clears this browser as today and signs out. Account data stays (account deletion is out of scope).

## 4. Data
Tables of our own in `public`, keyed to `auth.users.id`:
- **profiles**: one row per user (kind, company name, website, onboarded, when browser data was imported).
- **brands**: the `Brand` JSON. One per user for now (O-3).
- **projects**: one row per email: name, the `EmailDoc` JSON, created / last edited. Many per user, up to a limit (O-6). New fields (status, thumbnail, folder…) can be added later by a new migration.
- **ai_usage**: AI runs per user per day. Users can read their own count but can't change it.

The clipboard (`aed.clip.v1`) stays in the browser: it's a copy-paste buffer, not account data.

## 5. Dependencies and blockers
- FR-001 is live (Supabase Auth in production, 2026-12-28).
- **Part A (no blockers):** code, tests with a faked database, migration files. Claude shows each migration's SQL before anything is applied.
- **Part B (Taha):** apply the migrations to the Supabase project (SQL editor or Supabase CLI), then run the runbook checks with two accounts.
- Without Supabase env vars (local dev, rollback), the app keeps using localStorage only, exactly as today; the projects page shows the one email in this browser.

## 6. Constraints
- Additive and safe to deploy before the migrations run: if the tables are missing, the app falls back to localStorage and logs a warning; it never breaks the editor.
- No Supabase secret key: every query runs as the signed-in user, so row-level security is the only gate and must be right.
- Projects page: minimal effort, existing components and styles, no new design work.
- Supabase free tier (500 MB database is far more than JSON emails need).
- No paid AI calls in tests.

## 7. Acceptance criteria
- Given a browser with this user's onboarded profile, a brand and an email in localStorage, when they sign in for the first time after FR-002 with an empty account, then the database holds the profile, the brand and the email as their first project (with its name), and the editor opens it without onboarding.
- Given an account that already has data, when it signs in on a browser holding someone else's localStorage, then nothing from that browser is copied; given the copy has run once, it never runs again.
- Given user A, when A's session tries to read or change B's rows (through our routes or directly through Supabase's API), then it gets nothing / is refused.
- Given a user with several projects, when they open `/projects`, then they see all of them, newest first, and clicking one opens it in the editor.
- Given the projects page, when the user clicks "New email" and starts an email, then a new project appears in the list.
- Given an edit in the editor, when the user stops for about 2 seconds, then the database has the new version; opening the project on another device shows it.
- Given a signed-in user on a second browser, when they open `/app`, then their brand and latest project load from the database.
- Given a user at the daily cap (15 runs), when they generate or edit, then they get 429 with a clear message and no Anthropic call is made.
- Given the migrations haven't been applied, when the app runs, then it behaves as before FR-002 (localStorage) and logs a warning.
- `tsc`, `eslint` and `vitest` pass; tests cover projects, the copy, the cap and the fallback with a faked database.

(O-5, copying the old preview profile, is deliberately not an acceptance criterion: it can be cut without failing this FR.)

## 8. Open questions
**All answered 2026-12-28** (D-021 … D-028):
- **O-1** Daily cap: **15 AI runs** per user per day (generate and edit each count as one), resetting at midnight UTC.
- **O-2** Shared browsers: browser data is copied only into an **empty** account, once, with a toast ("We brought over your brand and email from this browser"). Accepted for the MVP; `/reset` clears a browser.
- **O-3** One brand per user: **yes**. (Emails are many projects, see O-6.)
- **O-4** Two tabs editing the same project: **last save wins**.
- **O-5** Copy profiles left from the old preview sign-in: **yes, low priority**. Nice-to-have, first on the cut line, not part of the acceptance criteria.
- **O-6** Projects page: list, open, new and **delete** (with a confirm). Rename stays in the editor's project-name field. Max **100 projects per user**, enforced in the database.
- **O-7** Landing: today's flow stays (sign-in → onboarding → editor; `/app` opens the latest project). The projects page is reached from a "Projects" link in the editor's top bar.
