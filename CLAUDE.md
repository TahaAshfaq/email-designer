@AGENTS.md

# Emolu: project context

Emolu is an AI email designer. A person describes an email (or pastes their text, or picks a template) and gets an editable, on-brand email they can copy into Gmail. The product is in MVP / testing.

- Live site: https://email-designer-xi.vercel.app (landing at `/`, editor at `/app`, `/signup`, `/onboarding`, `/reset`)
- Repo: TahaAshfaq/email-designer, branch `main`. Every push to `main` deploys production on Vercel.
- Vercel project `prj_vG8DnxnFAgJcoGXR4mu5f7Dib2pc`, team `team_OKwqpw6xI1zAZluNMTXPAFWr`.

## Stack and rules

- Next.js 16.5 App Router with `cacheComponents` (use `"use cache"` in functions; no route-segment `runtime` config). Read `node_modules/next/dist/docs/` before using unfamiliar Next APIs.
- TypeScript, Tailwind v4, lucide-react, zod v4, mjml 5 (server-side), `@anthropic-ai/sdk`, `@vercel/blob`.
- Check work with `npx tsc --noEmit`, `npx eslint src` and `npm test` (Vitest; Supabase and other external services are faked in `test/`). On a fresh clone run `npm ci` and `npx next typegen` once, or `tsc` fails on `LayoutProps`. Dev server: `npx next dev -p 3000`. Browser checks with Playwright (preinstalled in cloud sessions); hide the Next dev badge with `nextjs-portal{display:none!important}`.
- The AI never writes HTML: it returns an `EmailDoc` JSON (`src/lib/email/schema.ts`) and the renderer (`src/lib/email/render.ts`, `tokens.ts`) turns it into MJML → HTML.

## Environment variables (on Vercel, encrypted)

`ANTHROPIC_API_KEY`, `CLAUDE_MODEL` (currently `claude-haiku-5-5` while testing), `AUTH_SECRET` (signs the preview session cookie), `BLOB_READ_WRITE_TOKEN` (uploads), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (real accounts, Supabase project `emolu`, ref `izttewkhuznhpsffcgyq`, East US; set for all environments since 2026-12-28; setup in `docs/platform/runbooks/FR-001-GO-LIVE.md`). The old `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` custom flow is superseded by Supabase and not needed. All variables are listed in `.env.example`.

- Never put keys in code, commits or chat. Changing an env var needs a production redeploy to take effect.
- Do not trigger paid AI runs (generate/edit) on the user's behalf without their confirmation.

## Data and accounts

- Database (FR-002, branch `feat/fr-002-database`, not merged yet): Supabase tables `profiles`, `brands`, `projects`, `ai_usage` in `public` with row-level security; migrations in `supabase/migrations/` (applied by Taha in the SQL Editor; never edit an applied one). Every query runs as the caller (no service-role key). Go-live steps: `docs/platform/runbooks/FR-002-GO-LIVE.md`. Auth has two modes, picked by env (`src/lib/auth/provider.ts`):
  - **Supabase** (both `NEXT_PUBLIC_SUPABASE_*` set): production since 2026-12-28. Google or email magic link; session in `sb-…` cookies, verified with `getClaims()`; `src/proxy.ts` refreshes it on every request. A Bearer JWT also works for API clients.
  - **Preview** (otherwise; local dev without `.env.local`, or a rollback): the signed cookie `emolu_session` (HMAC-SHA256 with `AUTH_SECRET`). MVP only: to be removed once the MVP is done (D-006).
- Protected API routes (generate POST, upload, upload/client, brand/extract, company/lookup, account*, projects*) start with `requireUser` and return 401 otherwise. Every API route must be listed in `src/lib/auth/routes.ts` as public or protected; a test enforces it.
- Daily AI cap: 15 generate runs per user per UTC day (`consume_ai_run()`), 429 before any Claude call; no cap in preview mode; if the `ai_usage` table is missing, runs are allowed with a warning. Max 100 projects per user (409). No other rate limits.
- With an account, the database is the source of truth; browser localStorage is a cache written first: `aed.profile.v1`, `aed.brand.v1`, `aed.doc.v1`, `aed.name.v1`, `aed.clip.v1`, plus `aed.project.v1` (open project id) and `aed.unsaved.v1` (project with unconfirmed changes). In preview mode, or while the database is unavailable, localStorage is the only store, as before.
- On first load an empty account gets this browser's profile, brand and email copied in once (`/api/account/import`); a finished onboarding left by an old sign-in (`preview` or `google:…` id) counts too (D-038). The editor opens `?project=<id>` or the latest project, autosaves about 2 s after a change, and has a bare-bones `/projects` page (list, open, new, delete).
- `/reset` clears `aed.*` keys, signs out and goes to `/signup`; it doesn't touch the account. With an account, redoing onboarding also needs the user's rows deleted in Supabase (runbook, Troubleshooting).
- Without Supabase env vars, `/api/auth/preview` gives a preview sign-in (it returns 403 once Supabase or the old Google flow is configured, as in production).

## Where things live

- Landing: `src/app/page.tsx`, `src/components/landing/` (`HeroSky.tsx` + `skyArt.ts`, `EmailJourney.tsx` before/scan/after demo, `Plane.tsx`, `Reveal.tsx`). Showcase thumbnails in `public/showcase/*.webp` (made by `scripts/showcase-thumbs.js`), data in `src/lib/landing/showcase.ts`, renders from `src/app/api/showcase`.
- Landing brand: Fredoka (`font-fun`) + Poppins (`font-display`); candy pink scale (#FFF4FE … #C50DBF), ocean blue scale (#F1FDFF … #1272C8), ink #1D1135. Playful (Gamma / Duolingo feel). Gradient pill buttons (`pill-copy`, `pill-export`, `pill-solo`). Headline "Emails shouldn't be boring as fu**".
- Auth: `src/lib/auth/` (`provider.ts`, `require.ts`, `routes.ts`, `redirect.ts`, `client.ts`, `preview.ts` + `session.ts`, `supabase/{env,server,proxy,provider}.ts`), `src/proxy.ts`, `src/app/api/auth/{google,callback,email,me,logout,preview,callback/google}`. Platform docs and decisions: `docs/platform/`.
- Accounts and projects: `src/lib/db/` (server: client, errors, account, projects, usage), `src/lib/account/` (browser: `local.ts` cache keys, `client.ts` sync, import, project calls, autosave), `src/app/api/account/*`, `src/app/api/projects/*`, `src/app/projects/page.tsx` + `src/components/projects/Projects.tsx`, `supabase/migrations/`. Tests fake the database in `test/fake-db.ts`.
- Onboarding: `src/components/onboarding/` (`Onboarding.tsx`, `Signup.tsx`, `StartChooser.tsx`, `ResetAccount.tsx`), `src/lib/onboarding/profile.ts`. Flow: Google signup → company or individual → website (company lookup auto-finds site + logo) → brand (auto-extract or set up later) → address (skippable) → start: paste my email (lock-text toggle) / generate from prompt / 8 templates.
- Web lookup: `src/lib/web/fetchPage.ts` (blocks private IPs), `src/app/api/company/lookup`, `src/app/api/brand/extract`.
- Editor: `src/components/studio/` (`Studio.tsx`, `Composer.tsx`, `Inspector.tsx`, `BrandDialog.tsx`, TopBar). No top bar on the empty-state start screens.
- AI: `src/app/api/generate/route.ts`, `src/lib/ai/prompt.ts` (supports `lockText` = use pasted text verbatim, and attachments: images, videos, PDF/text).
- Email model: `schema.ts`, `defaults.ts`, `tokens.ts`, `render.ts`, `templates.ts` in `src/lib/email/`.

## Decisions already made

- **Brand extraction:** the user is happy with the heuristic in `src/app/api/brand/extract` as of commit 7d7102c. A later rewrite was rolled back because quality dropped. Don't rewrite it without being asked; only additive changes. Gradient detection was added on top.
- **Flexible brand model:** `secondaryColor` and `accentColor` are optional (null = not part of the brand, falls back to the primary). The primary can be a gradient (`gradient: {angle, stops[2-3]} | null`), applied via `.aed-grad` / `.aed-gbtn` classes inlined with `<mj-style inline="inline">`.
- **Pricing section** on the landing page is a dummy placeholder.

## Open items

- FR-001 is live (Supabase + Google, 2026-12-28). Left from B1: a custom SMTP sender, so email sign-in links reach people outside the Supabase organisation (runbook step 4).
- FR-002 (database + projects page + 15/day AI cap): code done on `feat/fr-002-database` (A1–A9, tracker in `docs/platform/specs/FR-002-tasks.md`). Left: B1 (Taha applies the migrations), B2 (runbook checks, including the first real-Supabase browser check of the editor and `/projects`), then merge to `main`.
- Until FR-002 is merged and its tables exist, any Google account can run generate without limit; keep the Anthropic Console spend limit either way.
- A real AI run with lock-text on has not been verified yet.
- Ideas offered but not accepted: "Start over" button in the editor, dark-mode-only detection in extraction, AI screenshot-based brand extraction.

## Working agreements (platform work, from FR-001)

- Flow: FR → spec → plan → tasks → implementation; backend first, then frontend. Docs in `docs/platform/` (start with its `README.md`; background in `CLAUDE-CONTEXT.md`).
- One task at a time from the tasks file; stop after each task and wait for "committed".
- Additive changes only; do not change existing behaviour unless the task says so.
- Never commit or push. Stage by explicit path; show the staged list and a commit message (one line per bullet).
- Never print or commit secrets or .env values.
- Migrations: show the SQL first, wait for approval, never edit an applied migration.
- No live or paid API calls without a written plan, a hard cap and an explicit go.
- Fake external services in tests. Gates before staging: `npx tsc --noEmit`, `npx eslint src`, tests; UI changes also checked in a real browser.
- Log every decision in `docs/platform/DECISIONS.md`; update the tasks tracker after each task. Ask before resolving an open question; propose a default.
