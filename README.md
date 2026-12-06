# OpenSky

A single-author social blog: one person posts photos and video, friends sign in
to like and comment, and a live map shows where the author is on the road. It
runs at [openskyjourney.com](https://openskyjourney.com).

Next.js 16 (App Router), React 19, Auth.js, Drizzle on Postgres, Vercel Blob,
MapLibre, Tailwind v4.

## What it does

**Feed.** Photo, video and carousel posts with pinned posts first, then newest.
Pagination is a keyset cursor, so posts published while someone is scrolling
never shift or repeat a page. Video autoplays in view, with a muted fallback
where the browser blocks sound.

**Posting.** The Studio is the author's side: a composer with drag-and-drop,
drafts, scheduled posts and archive. Media is prepared in the browser before
upload: HEIC is converted, images are compressed, a blur placeholder is
generated and the capture location is read from EXIF. Uploads go straight to
Vercel Blob and continue in the background while the author keeps using the
app. A cron route publishes scheduled posts when their time passes.

**Friends.** Anyone can create an account with Google or email and password.
Friends can react to posts and comments, write threaded replies, see who liked
a post, and edit their own avatar, display name and link. The author can
delete comments and suspend accounts from the Studio.

**Journey map.** A phone GPS logger (OwnTracks or Overland) posts location
fixes to `/api/track`, gated by a shared secret. `/journey` draws the latest
position and the recent route. The author can pause sharing at any time;
while paused, no fixes are recorded and the map shows nothing.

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
| `TRACK_INGEST_SECRET` | for the map | Shared secret for `/api/track` |
| `RESEND_API_KEY`, `EMAIL_FROM` | for password reset | Transactional email |

The site name, handle, tagline and links are set in `lib/site-config.ts` or
through the `NEXT_PUBLIC_SITE_*` variables.

## Layout

- `app/(app)/` — signed-in pages: feed, post detail, profile, studio
- `app/journey/` — the map
- `app/api/` — auth, blob upload tokens, the publish cron, location ingest
- `components/` — feed, social, studio, journey and UI primitives
- `db/schema.ts` — users, posts, media, comments, reactions, locations
- `lib/` — queries, media pipeline, auth helpers, validation

## Scripts

```bash
npm run lint
npm run typecheck
npm run db:generate   # write a migration from schema changes
npm run db:studio     # browse the database
```
