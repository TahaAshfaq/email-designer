# Platform (auth, database, API)

Backend work that turns Emolu from a browser-only MVP into a product with accounts, stored data and an API (and later an MCP server).

| FR | What | Status |
|---|---|---|
| [FR-001](FR-001-supabase-auth.md) | Supabase Auth (Google + email), JWT sessions, protected API routes | live in production (2026-12-28); custom SMTP still to do |
| [FR-002](FR-002-supabase-database.md) | Supabase database: profiles, brands, projects (moves data out of localStorage), simple projects page, daily AI cap | code done on `feat/fr-002-database` (A1–A9; [spec](specs/FR-002-spec.md), [tasks](specs/FR-002-tasks.md)); next: B1 apply migrations and B2 checks from the [go-live runbook](runbooks/FR-002-GO-LIVE.md), then merge |
| FR-003 | Public API keys / OAuth for an MCP server | not started |

Files: [CLAUDE-CONTEXT.md](CLAUDE-CONTEXT.md) (findings from the first session) · [CONTEXT.md](CONTEXT.md) · [DECISIONS.md](DECISIONS.md) · [specs/](specs/) · [runbooks/](runbooks/)

## Kickoff prompt for a new session

```
I'm the developer on Emolu's platform module. Read these first, in order, and do not write code yet:
1. CLAUDE.md
2. docs/platform/README.md, CLAUDE-CONTEXT.md, CONTEXT.md, DECISIONS.md
3. docs/platform/specs/FR-002-tasks.md (and FR-002-spec.md)
Then summarise in under 15 lines: what we're building, the guardrails, what's done, what's next, open questions.
```
