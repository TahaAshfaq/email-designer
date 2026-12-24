# Platform (auth, database, API)

Backend work that turns Emolu from a browser-only MVP into a product with accounts, stored data and an API (and later an MCP server).

| FR | What | Status |
|---|---|---|
| [FR-001](FR-001-supabase-auth.md) | Supabase Auth (Google + email), JWT sessions, protected API routes | code done (A1–A6); waiting on B1 (Supabase setup, see runbook) |
| FR-002 | Supabase database: profiles, brands, emails (moves data out of localStorage) | not started |
| FR-003 | Public API keys / OAuth for an MCP server | not started |

Files: [CLAUDE-CONTEXT.md](CLAUDE-CONTEXT.md) (findings from the first session) · [CONTEXT.md](CONTEXT.md) · [DECISIONS.md](DECISIONS.md) · [specs/](specs/) · [runbooks/](runbooks/)

## Kickoff prompt for a new session

```
I'm the developer on Emolu's platform module. Read these first, in order, and do not write code yet:
1. CLAUDE.md
2. docs/platform/README.md, CLAUDE-CONTEXT.md, CONTEXT.md, DECISIONS.md
3. docs/platform/specs/FR-001-tasks.md
Then summarise in under 15 lines: what we're building, the guardrails, what's done, what's next, open questions.
```
