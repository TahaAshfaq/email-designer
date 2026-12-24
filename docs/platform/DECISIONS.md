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

## Open decisions
None for FR-001 (O-1 … O-6 answered in D-005 … D-010).

## Before launch (after MVP)
- Remove the preview sign-in (`/api/auth/preview`, the preview provider, the Signup button) per D-006.
