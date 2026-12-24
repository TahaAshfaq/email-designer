# Context

**Goal.** Emolu (AI email designer, MVP / testing) has no database and a hand-rolled cookie session. To store user data server-side, protect paid endpoints and later expose an MCP server, it needs real accounts. Supabase is the chosen platform (Postgres + Auth + optional Storage).

**People.** One developer (Taha) working with Claude Code. Earlier work was done from a design perspective, entirely in Claude Code cloud sessions.

**Current state (Dec 2026).**
- Next.js 16.5 on Vercel; every push to `main` deploys production.
- Session: `emolu_session` cookie, HMAC-signed with `AUTH_SECRET` (`src/lib/auth/session.ts`). Custom Google OAuth routes exist but Google was never configured, so only the "preview" sign-in is used.
- All user data (profile, brand, current email) in browser localStorage, keyed to the session `sub`.
- `/api/generate` (paid Claude calls), `/api/upload`, `/api/brand/extract`, `/api/company/lookup` have no auth check.
- No tests, no CI.

**Order of work.** Auth first (FR-001), then database (FR-002), then API keys / MCP (FR-003).

**Constraints.**
- Quick development is a priority: keep the workflow docs lean.
- Additive: production must keep working when code ships before Supabase env vars are set.
- No paid AI runs without the user's go.
- Cloud sessions cannot reach `*.supabase.co` (network allowlist), so the real sign-in is checked locally or on a Vercel preview.
