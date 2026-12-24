# FR-001 spec: Supabase Auth

## 1. Approach
Use Supabase Auth through `@supabase/ssr` (cookie-based, PKCE). We don't sign or store JWTs ourselves.

**How the tokens work**
- On sign-in, Supabase returns an **access token** (a JWT, ~1 hour) and a **refresh token**. `@supabase/ssr` stores them in `sb-<ref>-auth-token` cookies.
- `src/proxy.ts` runs on page requests, calls `supabase.auth.getClaims()`, and writes refreshed cookies when the access token is near expiry.
- On the server, `requireUser()` calls `getClaims()`. With asymmetric signing keys (ES256), this verifies the JWT signature locally against the project's cached JWKS, so most requests don't make a network round trip to Supabase.
- The same access token sent as `Authorization: Bearer <jwt>` is accepted by `requireUser()`. That's the path for API clients and the MCP server in FR-003.

## 2. Data model
None of our own. `auth.users` is managed by Supabase. (Profiles table: FR-002.)

## 3. Modules
```
src/lib/auth/
  types.ts          AuthUser { id, email, name, picture, preview? }; AuthProvider interface
  supabase/server.ts  createServerClient (cookies from next/headers) — route handlers, server components
  supabase/client.ts  createBrowserClient — signup page (magic link)
  supabase/proxy.ts   updateSession(request) used by src/proxy.ts
  provider.ts       getAuthProvider(): Supabase if env set, else Preview (existing session.ts)
  require.ts        requireUser(req) → AuthUser | 401 Response; getUser(req) → AuthUser | null
  session.ts        unchanged; used only by the preview provider
src/proxy.ts        session refresh; matcher skips static files, images, /api/showcase
```
`AuthProvider` = `{ getUser(req): Promise<AuthUser|null>; signOut(req, res): Promise<void>; configured: boolean }`. Tests inject a fake.

## 4. API
| Route | Method | Auth | Behaviour |
|---|---|---|---|
| `/api/auth/google` | GET | public | Supabase configured: `signInWithOAuth({provider:'google', redirectTo:/api/auth/callback?next=…})` → redirect. Else: existing custom flow (unchanged) |
| `/api/auth/callback` | GET | public | **new.** `exchangeCodeForSession(code)` → redirect to `next` (same-site path only, default `/onboarding`). Errors → `/signup?error=…` |
| `/api/auth/email` | POST | public | **new, if O-1.** `{email}` → `signInWithOtp` with `emailRedirectTo` callback. 400 bad email, 429 passed through from Supabase |
| `/api/auth/me` | GET | public | Same shape as today: `{ user: {sub,email,name,picture,preview?} \| null, googleConfigured }`. `googleConfigured` = Supabase configured or old Google env set |
| `/api/auth/logout` | POST | public | Supabase `signOut()` + delete `emolu_session` |
| `/api/auth/preview` | POST | public | Unchanged; returns 403 when Supabase is configured (O-2) |
| `/api/auth/callback/google` | GET | public | Unchanged (old flow, only used without Supabase) |
| generate, upload, upload/client, brand/extract, company/lookup | * | **required** | `requireUser` first line → 401 `{error:"Sign in to continue."}` |
| render, showcase, video-info | * | public | unchanged |

`requireUser` accepts the cookie session or a Bearer token. Preview users count as signed in only when Supabase isn't configured.

## 5. Frontend
- `Signup.tsx`: Google button unchanged (still `/api/auth/google`). If O-1: email field + "Send link" → `/api/auth/email` → "Check your inbox". Show `?error=` messages.
- `Studio.tsx` / onboarding calls to protected routes: on 401, `router.replace('/signup')`.
- `fetchMe` unchanged.

## 6. Security
- `next` redirect param: only paths starting with `/` and not `//`.
- Never trust `getSession()` on the server; always `getClaims()` (verified).
- Publishable key is public by design; no Supabase secret key in FR-001.
- Supabase redirect allow-list: production URL, `http://localhost:3000/**`, Vercel preview wildcard.

## 7. Audit and logging
Supabase keeps auth audit logs. We log 401s on protected routes (route name only, no tokens) via `console.warn`.

## 8. Test plan (Vitest, all fakes, no network)
- `require.ts`: no session → 401; cookie user → user; Bearer token → user; preview user rejected when Supabase configured.
- `provider.ts`: picks Supabase vs Preview by env.
- `callback`: missing code → `/signup?error`; `next` open-redirect cases; success → `next`.
- `me`: maps Supabase user (`user_metadata.full_name`, `avatar_url`) to the old shape.
- **Rule test:** every `src/app/api/**/route.ts` is listed in `src/lib/auth/routes.ts` as `public` or `protected`; protected ones import `requireUser`. A new unlisted route fails.
- Protected routes: 401 without a user, and the Anthropic client is never constructed (fake).
- Manual (Taha, Part B): Google sign-in, magic link, refresh after 1h, sign out, `/reset`, on localhost and a Vercel preview.

## 9. Cut line
Drop first: email sign-in (O-1) → Bearer-token support (can come with FR-003) → 401 redirect handling in the editor.

## 10. Open items
O-1 … O-6 in the FR, each with a proposed default.
