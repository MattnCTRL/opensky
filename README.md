# OpenSky

A single-author social blog: one person posts photos and video, friends sign in
to like and comment. It runs at [openskyjourney.com](https://openskyjourney.com).

Next.js 16 (App Router), React 19, Auth.js, Drizzle on Postgres, Vercel Blob,
Tailwind v4. `ios/` holds a small native iPhone shell around the site.

## What it does

**Feed.** Photo, video and carousel posts with pinned posts first, then newest.
Pagination is a keyset cursor, so posts published while someone is scrolling
never shift or repeat a page. Video autoplays in view, with a muted fallback
where the browser blocks sound.

**Posting.** The author gets a floating button on every page. One tap opens
the photo picker, and the composer sheet appears with the picked media, a
caption and a location; drafts and scheduling sit behind one more tap. The
Studio manages existing posts and moderation. Media is prepared in the browser before
upload: HEIC is converted, images are compressed, a blur placeholder is
generated and the capture location is read from EXIF. Uploads go straight to
Vercel Blob and continue in the background while the author keeps using the
app. A cron route publishes scheduled posts when their time passes.

**Friends.** Anyone can create an account with Google or email and password.
Friends can react to posts and comments, write threaded replies, see who liked
a post, and edit their own avatar, display name and link. The author can
delete comments and suspend accounts from the Studio.

**Abuse control.** Account creation and password-reset requests pass an
invisible bot check (Vercel BotID) and a hidden honeypot field, and every
sign-in, sign-up and reset path is rate limited per address, with site-wide
daily ceilings on new accounts and reset emails. Every table has row-level
security enabled with no policies, so the database is reachable only through
the app's own connection.

**Ownership without an admin account.** Posting and moderation rights are not
stored anywhere. They are derived on every request from one environment
variable, `OWNER_EMAIL`, so there is no admin row to escalate to.

## Run it locally

```bash
npm install
npm run db:push   # create the tables
npm run dev       # http://localhost:3000
```

[SETUP.md](SETUP.md) walks through creating the database, the Google OAuth
client and the Vercel project.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string |
| `AUTH_SECRET` | yes | Auth.js signing secret (`npx auth secret`) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | yes | Google sign-in |
| `OWNER_EMAIL` | yes | The one account that can post and moderate |
| `BLOB_READ_WRITE_TOKEN` | for uploads | Vercel Blob |
| `CRON_SECRET` | for scheduling | Bearer token for `/api/cron/publish` |
| `RESEND_API_KEY`, `EMAIL_FROM` | for password reset | Transactional email |

The site name, handle, tagline and links are set in `lib/site-config.ts` or
through the `NEXT_PUBLIC_SITE_*` variables.

## Layout

- `app/(app)/` — signed-in pages: feed, post detail, profile, studio
- `app/api/` — auth, blob upload tokens, the publish cron
- `components/` — feed, social, studio and UI primitives
- `db/schema.ts` — users, posts, media, comments, reactions, rate limits
- `lib/` — queries, media pipeline, auth helpers, validation

## Scripts

```bash
npm run lint
npm run typecheck
npm run db:generate   # write a migration from schema changes
npm run db:studio     # browse the database
```
