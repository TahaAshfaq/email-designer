# FR-001: Supabase Auth

## 1. Goal
People sign in to Emolu with a real account (Google, and email if agreed) managed by Supabase Auth. The server knows who is calling on every request through a verified JWT, so paid and abusable endpoints can refuse anonymous callers. This is the base for the database (FR-002) and for API/MCP access (FR-003).

## 2. In scope / out of scope
- **In:** Supabase Auth with Google sign-in; optional email sign-in (O-1); session refresh in `src/proxy.ts`; server helper `requireUser()`; auth on `/api/generate`, `/api/upload`, `/api/brand/extract`, `/api/company/lookup`; sign-out; keeping `/api/auth/me` response shape so the frontend barely changes; test setup (Vitest); `.env.example` and a go-live runbook.
- **Out (later):** database tables, profiles, moving localStorage data (FR-002); rate limits and usage quotas (FR-002, needs storage); API keys / OAuth for MCP (FR-003); roles/admin; account deletion.

## 3. Users and flows
1. **Google:** `/signup` → "Continue with Google" → Google consent → back to `/onboarding` (new) or `/app` (onboarded). Same as today's UI.
2. **Email (if O-1 = yes):** `/signup` → enter email → "Check your inbox" → click link → `/onboarding` or `/app`.
3. **Return visit:** session refreshes silently; no sign-in screen while the refresh token is valid.
4. **Sign out / `/reset`:** Supabase session ended, cookies cleared, `aed.*` cleared (as today), → `/signup`.
5. **Expired session in the editor:** an API call returns 401 → user is sent to `/signup` (their localStorage email is kept).

## 4. Data
- Users live in Supabase's built-in `auth.users`. No tables of our own in this FR.
- User id = Supabase UUID (`sub` claim). Profile in localStorage is keyed by `sub`, so existing testers redo onboarding once (O-4).

## 5. Dependencies and blockers
- **Part A (no blockers):** code, tests, fakes. Can start now.
- **Part B (Taha):** create Supabase project; create a Google OAuth client and add it to Supabase; set Site URL and redirect URLs; switch the project to asymmetric JWT signing keys; give `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to `.env.local` and Vercel. Steps in `runbooks/FR-001-GO-LIVE.md`.
- Cloud sessions can't reach Supabase, so the end-to-end sign-in is checked by Taha locally or on a Vercel preview.

## 6. Constraints
- Additive and safe to deploy early: without Supabase env vars the app behaves exactly as today (preview sign-in).
- No new paid services. Supabase free tier.
- Next 16: middleware is now `src/proxy.ts`.

## 7. Acceptance criteria
- Given Supabase is configured, when a user signs in with Google, then they land on `/onboarding` and `/api/auth/me` returns their id, email, name and picture.
- Given no session, when anything calls `/api/generate`, `/api/upload`, `/api/brand/extract` or `/api/company/lookup`, then it gets 401 and no paid or outbound call is made.
- Given a valid session whose access token expired, when the user loads any page, then the proxy refreshes it without a sign-in screen.
- Given a signed-in user, when they open `/reset` or sign out, then `/api/auth/me` returns `user: null`.
- Given Supabase env vars are not set, when the app runs, then preview sign-in works as it does today.
- Given `/api/auth/callback?next=https://evil.com`, then the user is redirected to a same-site path only.
- `tsc`, `eslint`, and `vitest` pass; a test fails if a new API route isn't listed as public or protected.

## 8. Open questions (Taha to answer)
**Answered 2026-12-24:** all proposals accepted (D-005 … D-010). O-2 adds: remove the preview sign-in once the MVP is done (D-006).

- **O-1** Email sign-in too? *Proposal:* yes, magic link (no passwords to manage), small UI addition.
- **O-2** Preview sign-in once Supabase is configured? *Proposal:* only when Supabase env vars are missing (local dev / today's prod). Never alongside real auth.
- **O-3** Which routes need sign-in? *Proposal:* generate, upload, brand/extract, company/lookup. Leave render, showcase, video-info public (cheap, used by the landing page).
- **O-4** Existing testers must redo onboarding once (their id changes). OK? *Proposal:* yes, it's MVP testing.
- **O-5** JWTs: OK to use Supabase's (D-004) rather than our own? *Proposal:* yes.
- **O-6** Commits: the workflow says Claude never commits, but this cloud session's files only reach you through git. *Proposal:* Claude commits to its `claude/...` branch and pushes; you review and merge to `main` yourself. Nothing goes to `main` from Claude.
