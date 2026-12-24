# Context from the first platform session (cloud, 2026-12-24)

What was found and agreed in the cloud session that started this module, so a local session doesn't need to redo it. `DECISIONS.md` wins if the two disagree.

## How the project was built so far
- All earlier commits were made by Claude Code **cloud sessions**: each cloned the repo into a temporary container, worked, pushed to GitHub, and Vercel deployed `main`. Nothing ran on Taha's machine.
- From FR-001 on, work moves to a **local** session in `C:\Raheel\taha proj\email-designer`: Taha commits himself, Supabase is reachable, and `.env.local` stays local. (Cloud containers can't reach `*.supabase.co`.)

## Architecture in short
- One Next.js 16.5 app on Vercel: landing, editor (`/app`), onboarding, and API routes in `src/app/api/`.
- The AI returns `EmailDoc` JSON (zod, `src/lib/email/schema.ts`); our renderer turns it into MJML → HTML. The AI never writes HTML.
- Auth today: HMAC-signed cookie `emolu_session` (`src/lib/auth/session.ts`). Custom Google OAuth is coded but never configured; only the preview sign-in is used.
- Storage: Vercel Blob for uploads. Everything else in browser localStorage (`aed.*` keys), keyed to the session `sub`.

## Findings
- **No database.** Data doesn't cross devices, one email per user, no server-side view of users.
- **Supabase recommended** (D-001): Postgres fits the JSON `EmailDoc` (JSONB), built-in Auth with Google, Storage, Row Level Security.
- **Security gap:** `/api/generate` (paid Claude calls) has no auth check and no rate limit; neither do upload, brand/extract, company/lookup. Fixed by FR-001 task A4; rate limits in FR-002.
- **No tests, no CI.** Vitest is added in FR-001 A1.
- `src/proxy.ts` is Next 16's name for middleware (see `node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`).

## MCP readiness
- The core suits an MCP well: JSON in, HTML out. Likely tools: `generate_email`, `edit_email`, `render_email`, `extract_brand`, `list_templates`, wrapping `src/lib/` functions.
- Blockers, in order: database (an MCP client can't read localStorage) → per-user auth tokens (Supabase JWT as Bearer, FR-001 adds support) → protected, rate-limited API → service layer shared by routes and the MCP server (FR-003).

## Other enhancements discussed (not planned yet)
CI gates on PRs and preview deployments; error tracking (Sentry or Vercel Observability) and AI cost per user; email history, multiple brands, versioning, share links (need FR-002); export to HTML or ESPs (Mailchimp, Resend).

## Workflow
Taha's spec-driven workflow (FR → spec → plan → tasks → one task at a time), lean version (D-003). Claude stages by explicit path and proposes a commit message; Taha commits. No paid AI runs or live calls without a written plan and Taha's go.
