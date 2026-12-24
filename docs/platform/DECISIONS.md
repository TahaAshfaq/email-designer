# Decisions (append-only)

| ID | Date | Decision | Source | Why |
|---|---|---|---|---|
| D-001 | 2026-12-24 | Use Supabase for auth and (later) the database | Taha | Postgres + Auth + Storage in one; Google OAuth built in |
| D-002 | 2026-12-24 | Auth before database: FR-001 auth, FR-002 database | Taha | Database rows need a user id to belong to |
| D-003 | 2026-12-24 | Follow the FR → spec → plan → tasks workflow, lean version: skip UI-REFERENCE, TEST-DATA-LOG and LOCAL-ONLY-FILES until a FR needs them; plan and tasks share one file | Taha ("ensure quick dev") | Speed |
| D-004 | 2026-12-24 | **PROPOSAL** Do not hand-roll JWTs. Supabase Auth issues them (short-lived access JWT + refresh token); `@supabase/ssr` keeps them in cookies; the server verifies with `auth.getClaims()` against the project's asymmetric signing keys (JWKS) | Claude, needs Taha | Hand-rolled JWT/refresh logic is where auth bugs live; the same JWT works later as a Bearer token for the API/MCP |

## Open decisions
See FR-001 section 8 (O-1 … O-6).
