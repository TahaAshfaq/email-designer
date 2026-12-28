# FR-001 plan and tasks

| Task | What | Plan (days) | My estimate | Implemented | Left | Status |
|---|---|---|---|---|---|---|
| A1 | Vitest setup; `AuthUser`/`AuthProvider` types; preview provider wrapping `session.ts` | 0.25 | 0.25 | 0.25 | 0 | done |
| A2 | Supabase clients (server/browser) + `src/proxy.ts` session refresh; provider switch by env | 0.25 | 0.25 | 0.25 | 0 | done |
| A3 | Auth routes on Supabase: google, callback (new), me, logout, preview 403 | 0.5 | 0.5 | 0.5 | 0 | done |
| A4 | `requireUser` (cookie + Bearer) on the 4 protected routes; route-list rule test | 0.25 | 0.25 | 0.25 | 0 | done |
| A5 | Frontend: error messages on `/signup`, 401 → `/signup`; email magic link if O-1 | 0.5 | 0.5 | 0.5 | 0 | done |
| A6 | `.env.example`, go-live runbook, CLAUDE.md update | 0.25 | 0.25 | 0.25 | 0 | done |
| B1 | (Taha) Supabase project + Google provider + SMTP sender + env vars; manual checks (runbook) | — | — | — | SMTP | done 2026-12-28 (Supabase, Google, env vars, local + preview + production checks); custom SMTP left |
| **Total** | | **2.0** | **2.0** | | | |

Order: A1 → A2 → A3 → A4 (backend), then A5 (frontend), A6. B1 can happen in parallel; A1–A4 don't need it.

## A1 Test setup and auth types
- Files: `package.json`, `vitest.config.ts`, `src/lib/auth/types.ts`, `src/lib/auth/preview.ts`
- Tests: preview provider reads/rejects cookies
- Done: `npx vitest run` green; tsc, eslint green; no behaviour change

## A2 Supabase clients and proxy
- Files: `src/lib/auth/supabase/{server,client,proxy}.ts`, `src/lib/auth/provider.ts`, `src/proxy.ts`, `package.json` (`@supabase/ssr`, `@supabase/supabase-js`)
- Tests: provider choice by env; proxy is a no-op without env
- Done: app runs exactly as today with no Supabase env

## A3 Auth routes
- Files: `src/app/api/auth/{google,me,logout,preview}/route.ts`, `src/app/api/auth/callback/route.ts` (new)
- Tests: callback errors and `next` validation; `me` mapping; preview 403 when configured
- Done: old flow untouched when Supabase env is missing

## A4 Protect routes
- Files: `src/lib/auth/require.ts`, `src/lib/auth/routes.ts`, the 4 route files
- Tests: 401 paths, Bearer path, rule test over all route files
- Done: anonymous calls get 401 before any paid/outbound call

## A5 Frontend
- Files: `src/components/onboarding/Signup.tsx`, `Studio.tsx`, `Onboarding.tsx`
- Tests: browser check with Playwright (preview mode, since Supabase is unreachable from cloud)
- Done: screens look as before; 401 sends to `/signup`

## A6 Docs
- Files: `.env.example`, `docs/platform/runbooks/FR-001-GO-LIVE.md`, `CLAUDE.md`
- Done: Taha can set up Supabase from the runbook alone
