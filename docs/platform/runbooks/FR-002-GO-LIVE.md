# FR-002 go-live: account database and daily AI cap

Turns on stored accounts: profile, brand and emails (projects) live in Supabase, the `/projects` page works,
and generate is capped at 15 runs per user per UTC day. Done by Taha (tasks B1 and B2); Claude can't do it.
About 45–60 minutes. Everything here is free tier and needs no paid AI run (one optional run in step 6 is your call).

There is one Supabase project (`emolu`, ref `izttewkhuznhpsffcgyq`) behind localhost, Vercel previews and production.
The env vars are already set everywhere (FR-001), so the only switches are: the tables existing, and the code being merged.

Placeholders: `<site>` is `https://email-designer-xi.vercel.app`; `<A>` and `<B>` are the user ids of two test accounts
(Supabase → **Authentication → Users**, column "UID").

## 0. Before you start
- Two Google accounts you can sign in with (A: your usual one; B: a second one). Both must be allowed by the
  Google consent screen (add B as a test user if the app is still in "Testing").
- The branch `feat/fr-002-database` pushed, with A1–A8 committed.
- Safe order: apply the tables (step 1) → check locally (step 4) → check the Vercel preview (step 5) → merge → check production (step 6).
  Merging before step 1 is also safe: the app falls back to this browser's storage and the cap stays off until the tables exist.

## 1. Apply the migrations (B1)
Supabase → **SQL Editor** → New query. Paste each file, run it once, in order. Do not edit them.
1. `supabase/migrations/0001_account_tables.sql` → "Success. No rows returned".
2. `supabase/migrations/0002_ai_usage.sql` → "Success. No rows returned".

If one fails halfway, stop and send Claude the error text (not keys). Never re-run a file that succeeded.

(Alternative with the Supabase CLI: `supabase link --project-ref izttewkhuznhpsffcgyq`, then `supabase db push`.
Use one method only; the CLI records what it applied, the SQL Editor doesn't.)

Check, in a new SQL Editor query (runs as `postgres`):
```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public' order by 1;
-- expect: ai_usage, brands, profiles, projects — all rowsecurity = true

select proname, prosecdef from pg_proc
where pronamespace = 'public'::regnamespace order by 1;
-- expect: consume_ai_run (true), enforce_project_limit (false), import_account (false), set_updated_at (false)
```

## 2. Advisors
Supabase → **Advisors → Security Advisor**, then **Performance Advisor**. Press "Rerun linter" on each.
- Expected and fine: a warning that `consume_ai_run` is a `SECURITY DEFINER` function signed-in users can call.
  That's on purpose: it is the only way to count a run, the cap is fixed inside it, and it only touches the caller's own row.
- Also fine: Auth warnings unrelated to FR-002 (leaked-password protection, MFA options), since Emolu has no passwords.
- Anything else marked **Error**, or any warning naming `profiles`, `brands`, `projects`, `ai_usage` or `import_account`
  (RLS disabled, policy missing, mutable search path, "multiple permissive policies"…): stop and send Claude the lint name.

**Result on 2027-01-01 (project `emolu`, after B1): 2 warnings, 1 info, all accepted, nothing changed (D-039).**

| Advisor | Lint | Level | Why it's accepted |
|---|---|---|---|
| Security | `0029_authenticated_security_definer_function_executable` on `public.consume_ai_run()` | WARN | Deliberate. It's the only way to count an AI run (users can only read `ai_usage`). The cap (15) is fixed inside the function and it only changes the caller's own row, so calling it directly can at worst use up your own runs. Revoking `EXECUTE` or switching to `SECURITY INVOKER`, as the lint suggests, would break the cap. |
| Security | `auth_leaked_password_protection` (Leaked Password Protection Disabled) | WARN | Not relevant: sign-in is Google or email link, there are no passwords. Leave it off unless passwords are added. |
| Performance | `0005_unused_index` on `projects_user_updated_idx` | INFO | Unused only because the app doesn't use the tables until FR-002 is merged. The projects list and "open the latest email" (`user_id`, newest `updated_at` first) need it. Keep it; look again only if it's still unused weeks after launch. |

If these come back later, they need no action. A new lint, or one of these on a different object, does.

## 3. Row-level security checks (two accounts)
These prove one user can't read or change another's rows, even by calling the database directly.

1. Sign in on `<site>` (or localhost) once with **A** and once with **B** (separate browsers or a private window),
   and finish onboarding with both, so each has rows. Create one email as B.
2. SQL Editor → the role selector at the bottom right → **authenticated** → pick **user A**. Every query below then runs
   exactly as A would through the Data API (same role, same `auth.uid()`). Run each one on its own:

| Query (as A) | Expect |
|---|---|
| `select user_id from profiles;` and the same for `brands`, `projects` | only A's id |
| `select * from projects where user_id = '<B>';` | 0 rows |
| `update projects set name = 'hacked' where user_id = '<B>';` | 0 rows updated |
| `delete from projects where user_id = '<B>';` | 0 rows deleted |
| `insert into projects (user_id, doc) values ('<B>', '{}');` | error: new row violates row-level security policy |
| `update profiles set onboarded = false where user_id = '<B>';` | 0 rows updated |
| `update ai_usage set runs = 0;` | error: permission denied for table ai_usage |
| `insert into ai_usage (user_id, day, runs) values ('<A>', current_date, 0);` | error: permission denied |
| `select import_account(null, null, null);` | `{"imported": false}` (A already has data) |

3. Switch the role selector back to **postgres** when done.

Without signing in (anon), the Data API returns nothing. Optional check from a terminal, using the publishable key
(public, but still don't paste it into chat):
```
curl "https://izttewkhuznhpsffcgyq.supabase.co/rest/v1/projects?select=id" -H "apikey: <publishable key>"
```
Expect an error ("permission denied for table projects") or `[]`, never rows.

## 4. Cap and project limit (still as user A in the SQL Editor)
```sql
-- 16 runs in one go: rows 1–15 allowed, the 16th not (runs stays 15).
select g, c.* from generate_series(1, 16) g cross join lateral consume_ai_run() c;
```
Now, in the app signed in as A, press Generate (any prompt): the composer shows
"You've used today's 15 AI runs. More tomorrow (midnight UTC)." No Claude call is made, so this costs nothing.

```sql
-- 101 projects in one statement: fails with "project limit reached" and adds nothing (the whole insert rolls back).
insert into projects (doc) select '{}'::jsonb from generate_series(1, 101);
```

Reset A's count afterwards, as **postgres**:
```sql
delete from ai_usage where user_id = '<A>';
```

## 5. App checks (locally first, then the Vercel preview)
Locally: `.env.local` already has the two `NEXT_PUBLIC_SUPABASE_*` values. Run `npx next dev -p 3000` and open `http://localhost:3000`.
Preview: push the branch, open its Vercel preview URL (redirect URLs for previews were added in FR-001 step 3).

- [ ] **Import:** in a browser that has an email from before FR-002, sign in with an account that has no rows
      (delete its rows first if needed: see Troubleshooting). Toast "We brought over your brand and email from this browser";
      Table Editor shows a profile, the brand and one project for that user. Reload: no second toast, no second project.
- [ ] **New email:** pick a template → the URL becomes `/app?project=<id>`; Table Editor → projects has the row.
- [ ] **Autosave:** rename the email, wait 3 s → the row's name and `updated_at` change. No "Not saved yet" hint.
- [ ] **Projects page:** top bar → Projects → your emails, newest first. Open each. Delete one (confirm) → gone from the list and the table.
- [ ] **Second browser:** sign in as the same user elsewhere → `/app` opens the latest email, with your brand.
- [ ] **Onboarding:** a brand-new account goes through onboarding; Table Editor shows its profile with `onboarded = true` and its brand.
- [ ] **Signed out:** `/api/projects` and `/api/account` return 401.
- [ ] Vercel → the deployment → Logs: no `[db] error` lines. (`[cap] 429` appears only if you hit the cap.)

## 6. Production
1. Merge `feat/fr-002-database` into `main` (opens production deploy). No env var changes are needed.
2. On `<site>`, repeat the quick ones from step 5: new email, autosave, Projects page, second browser.
3. Optional, your go: one real Generate (one paid call) → works and `ai_usage` shows 1 run for you today.
4. Keep the Anthropic Console spend limit in place; the cap is per user, not overall.

## Rollback
- **Code:** Vercel → Deployments → the last production deployment before the merge → **Instant Rollback**.
  The editor goes back to browser-only storage; each browser still has its cached copy, so nobody loses the email they had open.
- **Data:** leave the tables. Rows written meanwhile stay and are picked up again when FR-002 returns.
  Never drop the tables or edit an applied migration; changes come as a new migration (Claude writes it, you approve it).

## Troubleshooting
- Editor works but nothing reaches the tables, logs show `[db] unavailable`: the migrations aren't applied (step 1),
  or were applied to a different Supabase project.
- Logs show `[cap] usage table missing`: 0002 isn't applied; generate runs without a cap.
- "Not saved yet" stays up: the save request fails. Check the deployment logs for `[db] error` and send Claude the line.
- "You've reached 100 projects": the limit from D-027. Delete some on `/projects`.
- **Redo onboarding / start fresh as a tester:** `/reset` only clears this browser now; the account still has your profile,
  so you go straight to the editor. To really start over, delete your rows as **postgres**
  (`delete from projects where user_id = '<id>'; delete from brands where user_id = '<id>'; delete from profiles where user_id = '<id>';`),
  then open `/reset`.
