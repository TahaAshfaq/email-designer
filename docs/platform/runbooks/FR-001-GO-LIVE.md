# FR-001 go-live: Supabase Auth

Turns on real accounts (Google + email link). Until step 6, production keeps the preview sign-in.
About 30–45 minutes. Everything here is free tier. Done by Taha (task B1); Claude can't do it.

Placeholders: `<ref>` is your Supabase project ref (the part before `.supabase.co`);
`<site>` is `https://email-designer-xi.vercel.app`.

## 1. Create the Supabase project
1. supabase.com → New project. Pick a region close to your users; save the database password in your password manager.
2. **Project Settings → API Keys**: copy the **Project URL** and the **publishable key** (`sb_publishable_…`).
   Do not copy the secret key anywhere; FR-001 doesn't use it.
3. **Project Settings → JWT Keys**: confirm the key "in use" is asymmetric (ES256 or RS256). New projects are
   asymmetric by default. If it shows only a legacy shared secret, create a standby ECC (P-256) key and rotate to it.
   With a shared secret sign-in still works, but every request is checked by a call to Supabase (slower).

## 2. Google sign-in
1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth client ID** → Web application.
   (If asked, set up the consent screen first: app name Emolu, your support email, scopes `email`, `profile`, `openid`.)
2. **Authorised redirect URI**: `https://<ref>.supabase.co/auth/v1/callback` (only this one; Supabase handles the rest).
3. Supabase → **Authentication → Sign In / Providers → Google**: enable, paste the client ID and secret, save.

## 3. Redirect URLs
Supabase → **Authentication → URL Configuration**:
- **Site URL**: `<site>`
- **Redirect URLs** (add all three):
  - `<site>/**`
  - `http://localhost:3000/**`
  - `https://*-<your-vercel-team-slug>.vercel.app/**` (preview deployments)

## 4. Email sign-in (magic link) — needs your own email sender
Supabase's built-in email only delivers to members of your Supabase organisation, at about 2 emails per hour.
It's fine for testing with your own address, **not for real users**.
1. Pick an email provider with SMTP (Resend, Postmark, SES…) and verify a sending domain.
2. Supabase → **Authentication → Emails → SMTP Settings**: enable custom SMTP and enter the provider's details.
3. **Authentication → Rate Limits**: check the email limit (custom SMTP raises it; set what you're comfortable with).
4. Email provider is on by default (Authentication → Sign In / Providers → Email). Keep "Confirm email" on.
Until this is done, real users should use Google; the email form still shows but sending to outside addresses fails with "We couldn't send the email".

## 5. Local check (before touching production)
1. Create `.env.local` in the project folder (it's gitignored) with:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
   ```
   plus your existing `ANTHROPIC_API_KEY`, `AUTH_SECRET`, `BLOB_READ_WRITE_TOKEN` if you want the editor to work fully.
2. `npx next dev -p 3000`, open `http://localhost:3000/signup`, then run the checks in step 7.

## 6. Turn it on in Vercel
1. Vercel → project → Settings → Environment Variables: add both `NEXT_PUBLIC_SUPABASE_*` values for **Preview** first.
2. Push the FR-001 branch; open its preview URL and run the checks in step 7.
3. When happy, add both for **Production**, merge to `main`, and let it deploy (env changes need a new deployment).
4. From then on `/api/auth/preview` returns 403 and the preview button disappears.

## 7. Checks
- [ ] `/signup` shows "Continue with Google" and the email form; no preview button.
- [ ] Google: sign in → lands on `/onboarding` (new user) and `/api/auth/me` shows your email, name and picture.
- [ ] Email: send a link to your own address → open it **in the same browser** → lands on `/onboarding`.
- [ ] Generate an email in the editor (one paid call, your go) → works while signed in.
- [ ] Signed out (another browser): `POST /api/generate` returns 401 `{"error":"Sign in to continue."}`.
- [ ] Leave the tab open over an hour, reload: still signed in (session refreshed silently).
- [ ] `/reset` → back at `/signup`; `/api/auth/me` returns `user: null`.
- [ ] Supabase → Authentication → Users shows your account.

Existing testers redo onboarding once, since their user id changes (D-008).

## Rollback
Remove the two `NEXT_PUBLIC_SUPABASE_*` variables in Vercel and redeploy. The app goes back to the preview sign-in.
Note that this reopens the preview sign-in to anyone (D-006).

## Troubleshooting
- `/signup?error=state` after Google or an email link: the link was used twice, expired, or opened in a different browser
  from the one that asked for it (the sign-in is tied to that browser). Ask again.
- `redirect_to is not allowed` or you land on the Site URL instead of `/onboarding`: the URL is missing from step 3.
- Google says `redirect_uri_mismatch`: the redirect URI in step 2.2 must be the Supabase callback, exactly.
- Email form says "Too many sign-in emails": Supabase's email rate limit (step 4.3).
