# Decisions (append-only)

| ID | Date | Decision | Source | Why |
|---|---|---|---|---|
| D-001 | 2026-12-24 | Use Supabase for auth and (later) the database | Taha | Postgres + Auth + Storage in one; Google OAuth built in |
| D-002 | 2026-12-24 | Auth before database: FR-001 auth, FR-002 database | Taha | Database rows need a user id to belong to |
| D-003 | 2026-12-24 | Follow the FR → spec → plan → tasks workflow, lean version: skip UI-REFERENCE, TEST-DATA-LOG and LOCAL-ONLY-FILES until a FR needs them; plan and tasks share one file | Taha ("ensure quick dev") | Speed |
| D-004 | 2026-12-24 | **PROPOSAL** Do not hand-roll JWTs. Supabase Auth issues them (short-lived access JWT + refresh token); `@supabase/ssr` keeps them in cookies; the server verifies with `auth.getClaims()` against the project's asymmetric signing keys (JWKS) | Claude, needs Taha | Hand-rolled JWT/refresh logic is where auth bugs live; the same JWT works later as a Bearer token for the API/MCP |
| D-005 | 2026-12-24 | (O-1) Add email sign-in as a magic link (no passwords) | Taha (accepted default) | Small UI addition; nothing to store or reset |
| D-006 | 2026-12-24 | (O-2) Preview sign-in works only while Supabase env vars are missing; never alongside real auth. **Remove the preview sign-in entirely once the MVP is done**, so nobody can use it to get in | Taha | Keeps today's testing path, but it is a bypass and must not outlive the MVP |
| D-007 | 2026-12-24 | (O-3) Sign-in required on generate, upload (incl. `upload/client`), brand/extract, company/lookup; render, showcase, video-info stay public | Taha (accepted default) | Paid or outbound calls are protected; the cheap ones feed the landing page |
| D-008 | 2026-12-24 | (O-4) Existing testers redo onboarding once, since their user id changes | Taha (accepted default) | MVP testing; no data worth migrating |
| D-009 | 2026-12-24 | (O-5) D-004 accepted: use Supabase-issued JWTs, not our own | Taha (accepted default) | See D-004 |
| D-010 | 2026-12-24 | (O-6) Moot: work is now local, so Taha commits; Claude stages and proposes the message | Taha (accepted default) | Local session reaches the repo directly |
| D-011 | 2026-12-24 | Vitest 4, not 5: Vitest 5 needs `@types/node` ≥ 22 and the project is on 20 | Claude (A1) | Additive; no upgrade of existing dependencies |
| D-012 | 2026-12-24 | Route handlers use a per-request Supabase client (`createRequestSupabase`) that collects auth cookies and applies them to the response actually returned (redirects included), instead of `next/headers` cookies. The proxy runs on API routes too, so a session is refreshed before a handler reads it. The browser client (`supabase/client.ts`) is left for A5, only if the magic link needs it | Claude (A2) | One code path for proxy, routes and tests; refresh tokens are single-use, so refreshed cookies must never be dropped |
| D-013 | 2026-12-24 | Sign-out ends this browser's session only (`scope: "local"`), not the user's other devices | Claude (A2), Taha to confirm | Matches today's behaviour (cookie only) |
| D-014 | 2026-12-24 | `src/lib/auth/routes.ts` lists access per route **and method**. `GET /api/generate` (model name and cost estimate for the editor) stays public; `POST` is protected | Claude (A4), Taha to confirm | Costs nothing; the editor reads it on load |
| D-015 | 2026-12-24 | `upload/client` is protected on every call. It has no `onUploadCompleted`, so Vercel Blob never calls it without a user. If that callback is added later, the `blob.upload-completed` event must be let through (it is signed by Blob) | Claude (A4) | Avoids a silent break later |
| D-016 | 2026-12-24 | Email sign-in goes through a server route (`POST /api/auth/email`, public) rather than a browser Supabase client, so `supabase/client.ts` isn't needed. `/api/auth/me` gains an additive `emailSignIn` flag so the form only shows when Supabase is configured | Claude (A5) | One server code path; the existing response shape is unchanged |
| D-017 | 2026-12-24 | A 401 from a protected route sends the user to `/signup?error=expired`; localStorage (email, brand, profile) is kept. Not covered: uploads through `@vercel/blob`'s client (`upload/client`), which show the upload error instead | Claude (A5) | The Blob client hides the status code |
| D-018 | 2026-12-24 | Supabase's built-in email only reaches members of the Supabase organisation (about 2/hour), so a custom SMTP sender is part of go-live (runbook step 4) | Claude (A6), from Supabase docs | Without it the magic link fails for real users |
| D-019 | 2026-12-28 | FR-001 live: Supabase project `emolu` (East US, next to Vercel's `iad1`), ES256 signing keys, Google provider, `NEXT_PUBLIC_SUPABASE_*` set for all Vercel environments. Supabase's GitHub integration and OAuth Server are not used | Taha | Real accounts; preview sign-in now returns 403 in production |
| D-020 | 2026-12-28 | FR-002: data already in the browser (profile, brand, current email, project name) is copied into the database automatically the first time a user signs in with an empty account | Taha | Nobody redoes onboarding or loses their brand; replaces D-008 for anyone who hasn't redone it yet |
| D-021 | 2026-12-28 | (FR-002 O-1) Daily cap of **15 AI runs** per user (generate and edit each count), resetting at midnight UTC, enforced in Postgres | Taha (Claude proposed 30) | Tighter cost control while testing; easy to raise by migration |
| D-022 | 2026-12-28 | (FR-002 O-3) One brand per user for now | Taha (accepted default) | Multi-brand UI comes later |
| D-023 | 2026-12-28 | (FR-002 O-4) Two tabs editing the same project: last save wins | Taha (accepted default) | Real-time sync is out of scope |
| D-024 | 2026-12-28 | (FR-002 O-5) Copy profiles left from the old preview sign-in, but as a nice-to-have: first on the cut line, not an acceptance criterion | Taha | Not a priority; must not hold up FR-002 |
| D-025 | 2026-12-28 | FR-002 adds **projects**: every email is a project (many per user) with a bare-bones `/projects` page (list, open, new). Dashboard design is still in progress, so no UI effort beyond that; new fields come later by migration | Taha | Users need to get back to earlier emails |
| D-026 | 2026-12-28 | (FR-002 O-2) Browser data is copied only into an empty account, once; a toast says so. A shared browser can hand its data to a new empty account; accepted for the MVP | Taha (accepted default) | `/reset` clears a browser; the toast makes the copy visible |
| D-027 | 2026-12-28 | (FR-002 O-6) Projects page: list, open, new and delete (with a confirm); rename stays in the editor's name field; max 100 projects per user, enforced in Postgres | Taha (accepted default) | Test projects shouldn't pile up; the limit stops anyone filling the database |
| D-028 | 2026-12-28 | (FR-002 O-7) Keep today's flow (sign-in → onboarding → editor; plain `/app` opens the latest project). The projects page is reached from a top-bar link, not forced on anyone | Taha (accepted default) | The coming dashboard design can change it freely |
| D-029 | 2026-12-28 | FR-002 A1 SQL approved unchanged. Tables stay in the `public` schema, protected by row-level security and grants (no private schema + `api` functions, no default-privilege lockdown). Database → Advisors and the two-account checks are required go-live steps (runbook, A8) | Taha (Claude proposed adding a default-privilege lockdown) | A schema's name doesn't change its exposure; RLS was checked on a local Postgres 16 |

## Open decisions
None for FR-001 (O-1 … O-6 answered in D-005 … D-010). D-013 and D-014 are Claude's calls during A2–A4, waiting on Taha's OK.
None for FR-002 (O-1 … O-7 answered in D-021 … D-028).

## Before launch (after MVP)
- Remove the preview sign-in (`/api/auth/preview`, the preview provider, the Signup button) per D-006.
