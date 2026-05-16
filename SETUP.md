# Setup guide

Everything you need to get **Social** running locally and deployed. Phase 1
(foundation + auth + database) is complete; follow these steps once and you're
set for every phase after.

---

## 1. Create the database (Supabase Postgres — free)

1. Go to **[supabase.com](https://supabase.com)** → create a new project
   (pick a strong DB password — you'll need it in the connection string).
2. In the project: **Project Settings → Database → Connection string**.
   Choose the **Session pooler** tab and copy that string. (Session pooler
   is IPv4 and works for both the running app and schema migrations.)
3. Replace `[YOUR-PASSWORD]` in it with your DB password and put it in
   `.env.local` as `DATABASE_URL=...`

> Only the connection string matters — you don't need Supabase Auth or
> Storage; this app uses Google sign-in (Auth.js) and Vercel Blob.

## 2. Generate the auth secret

```bash
npx auth secret
```

Copy the value into `.env.local` as `AUTH_SECRET=...`

## 3. Set up Google sign-in (5 steps)

1. Open **[console.cloud.google.com](https://console.cloud.google.com)** →
   create a project (e.g. "Social").
2. **APIs & Services → OAuth consent screen** → choose **External** → fill in
   app name + your email → **Save**. (You can leave it in "Testing" mode; add
   your friends' emails under *Test users*, or click *Publish* to open it up.)
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID** →
   application type **Web application**.
4. Add **Authorized redirect URIs**:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR-DOMAIN/api/auth/callback/google` (add after first deploy)
5. Copy the **Client ID** and **Client secret** into `.env.local`:
   - `AUTH_GOOGLE_ID=...`
   - `AUTH_GOOGLE_SECRET=...`

## 4. Set yourself as owner

In `.env.local`:

```
OWNER_EMAIL=the-google-email-you-will-sign-in-with@gmail.com
```

That email — and only that email — gets posting + moderation powers. Everyone
else who signs in is a comment-only "friend". There is no admin account to
hack: ownership is derived from this value on every request.

## 5. Push the database schema

```bash
npm run db:push      # creates all tables in Supabase
# npm run db:studio  # optional: visual DB browser
```

## 6. Run it

```bash
npm run dev
```

Open <http://localhost:3000>. Sign in at `/signin` with your owner Google
account to confirm everything is wired.

---

## Deploying to Vercel (later, fine to skip for now)

1. `npm i -g vercel` then `vercel link` (or import the repo at vercel.com).
2. Add every variable from `.env.local` in **Project → Settings →
   Environment Variables**.
3. Add Blob storage (**Storage → Create → Blob**) — `BLOB_READ_WRITE_TOKEN`
   is injected automatically.
4. Set a `CRON_SECRET` env var (any random string) so the scheduled-post
   cron endpoint is protected.
5. Add the production redirect URI to your Google OAuth client (step 3.4).
6. `vercel --prod`.

> The repo is already on GitHub at **MattnCTRL/social** — the easiest path
> is "Import Project" from that repo on vercel.com, which wires up CI/CD
> (every push to `main` deploys; PRs get preview URLs).

### Scheduled posts

`vercel.json` defines a cron that runs `/api/cron/publish` every 30 min to
publish posts whose scheduled time has passed. **Note:** the Vercel Hobby
plan limits cron frequency (≈ once/day) — on Hobby, scheduled posts go live
on the next daily run, or you can flip a draft to published instantly from
**Studio → Manage**. Pro plans honor the 30-min schedule.

## Installing as an app (PWA)

On your phone, open the site in the browser → **Share → Add to Home
Screen**. It launches full-screen with a native feel. Posting from the
home-screen app uses your camera directly.

## Personalizing

Edit `lib/site-config.ts` (or set the `NEXT_PUBLIC_*` vars) to change your
name, handle, tagline, bio, and links.
