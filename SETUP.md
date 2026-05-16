# Setup guide

Everything you need to get **Social** running locally and deployed. Phase 1
(foundation + auth + database) is complete; follow these steps once and you're
set for every phase after.

---

## 1. Create the database (Neon Postgres — free)

1. Go to **vercel.com → your project → Storage → Create Database → Neon**
   (or [neon.tech](https://neon.tech) directly and create a free project).
2. Copy the **pooled** connection string (the host contains `-pooler`).
3. Put it in `.env.local` as `DATABASE_URL=...`

> No Vercel project yet? You can create the Neon project standalone now and
> connect it to Vercel later — only the connection string matters.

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
npm run db:push      # creates all tables in Neon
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
4. Add the production redirect URI to your Google OAuth client (step 3.4).
5. `vercel --prod`.

## Personalizing

Edit `lib/site-config.ts` (or set the `NEXT_PUBLIC_*` vars) to change your
name, handle, tagline, bio, and links.
