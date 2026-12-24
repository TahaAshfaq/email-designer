@AGENTS.md

# Emolu: project context

Emolu is an AI email designer. A person describes an email (or pastes their text, or picks a template) and gets an editable, on-brand email they can copy into Gmail. The product is in MVP / testing.

- Live site: https://email-designer-xi.vercel.app (landing at `/`, editor at `/app`, `/signup`, `/onboarding`, `/reset`)
- Repo: TahaAshfaq/email-designer, branch `main`. Every push to `main` deploys production on Vercel.
- Vercel project `prj_vG8DnxnFAgJcoGXR4mu5f7Dib2pc`, team `team_OKwqpw6xI1zAZluNMTXPAFWr`.

## Stack and rules

- Next.js 16.5 App Router with `cacheComponents` (use `"use cache"` in functions; no route-segment `runtime` config). Read `node_modules/next/dist/docs/` before using unfamiliar Next APIs.
- TypeScript, Tailwind v4, lucide-react, zod v4, mjml 5 (server-side), `@anthropic-ai/sdk`, `@vercel/blob`.
- Check work with `npx tsc --noEmit` and `npx eslint src`. Dev server: `npx next dev -p 3000`. Browser checks with Playwright (preinstalled in cloud sessions); hide the Next dev badge with `nextjs-portal{display:none!important}`.
- The AI never writes HTML: it returns an `EmailDoc` JSON (`src/lib/email/schema.ts`) and the renderer (`src/lib/email/render.ts`, `tokens.ts`) turns it into MJML → HTML.

## Environment variables (on Vercel, encrypted)

`ANTHROPIC_API_KEY`, `CLAUDE_MODEL` (currently `claude-haiku-5-5` while testing), `AUTH_SECRET` (signs the session cookie), `BLOB_READ_WRITE_TOKEN` (uploads). Not set yet: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (real Google sign-in; redirect URIs `https://email-designer-xi.vercel.app/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google`).

- Never put keys in code, commits or chat. Changing an env var needs a production redeploy to take effect.
- Do not trigger paid AI runs (generate/edit) on the user's behalf without their confirmation.

## Data and accounts

- No database. The session is a signed cookie `emolu_session` (HMAC-SHA256 with `AUTH_SECRET`).
- Profile, brand, current email and clipboard live in browser localStorage: `aed.profile.v1`, `aed.brand.v1`, `aed.doc.v1`, `aed.clip.v1`, `aed.name.v1`.
- To redo onboarding, the user opens `/reset` (clears `aed.*` keys, signs out, goes to `/signup`). Account data can't be cleared from the server.
- Until Google is configured, `/api/auth/preview` gives a preview sign-in (it returns 403 once Google is configured).

## Where things live

- Landing: `src/app/page.tsx`, `src/components/landing/` (`HeroSky.tsx` + `skyArt.ts`, `EmailJourney.tsx` before/scan/after demo, `Plane.tsx`, `Reveal.tsx`). Showcase thumbnails in `public/showcase/*.webp` (made by `scripts/showcase-thumbs.js`), data in `src/lib/landing/showcase.ts`, renders from `src/app/api/showcase`.
- Landing brand: Fredoka (`font-fun`) + Poppins (`font-display`); candy pink scale (#FFF4FE … #C50DBF), ocean blue scale (#F1FDFF … #1272C8), ink #1D1135. Playful (Gamma / Duolingo feel). Gradient pill buttons (`pill-copy`, `pill-export`, `pill-solo`). Headline "Emails shouldn't be boring as fu**".
- Auth: `src/lib/auth/session.ts`, `src/app/api/auth/{google,callback/google,me,logout,preview}`.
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

- The user needs to create Google OAuth credentials and add the two env vars.
- A real AI run with lock-text on has not been verified yet.
- Ideas offered but not accepted: "Start over" button in the editor, dark-mode-only detection in extraction, AI screenshot-based brand extraction, a database for cross-device accounts.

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
