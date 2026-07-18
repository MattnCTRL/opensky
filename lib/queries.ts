import { cache } from "react";
import { db } from "@/db";
import { eq, and, sql } from "drizzle-orm";
import { posts } from "@/db/schema";

export const FEED_PAGE = 12;

export type FeedPost = Awaited<
  ReturnType<typeof getFeedPage>
>["posts"][number];

/**
 * Published posts for the feed — pinned first, then newest. Fetches one extra
 * row so `hasNext` costs nothing.
 */
export async function getFeedPage(page = 0) {
  const rows = await db.query.posts.findMany({
    where: eq(posts.status, "published"),
    // createdAt/id are stable tiebreakers so cron-batch posts (which share a
    // publishedAt instant) keep a deterministic order across pages.
    orderBy: (p, { desc }) => [
      desc(p.pinned),
      desc(p.publishedAt),
      desc(p.createdAt),
      desc(p.id),
    ],
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)] },
    },
    limit: FEED_PAGE + 1,
    offset: page * FEED_PAGE,
  });
  return { posts: rows.slice(0, FEED_PAGE), hasNext: rows.length > FEED_PAGE };
}

/** Keyset cursor for infinite scroll — immune to offset shifts when posts
 * are published/pinned while the reader is mid-scroll. */
export type FeedCursor = {
  pinned: boolean;
  publishedAt: string | null;
  createdAt: string;
  id: string;
};

export function feedCursorFor(post: {
  pinned: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  id: string;
}): FeedCursor {
  return {
    pinned: post.pinned,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    createdAt: post.createdAt.toISOString(),
    id: post.id,
  };
}

/** The feed page strictly after `cursor` in feed order. */
export async function getFeedAfter(cursor: FeedCursor) {
  const publishedAt = cursor.publishedAt ?? cursor.createdAt;
  const rows = await db.query.posts.findMany({
    where: and(
      eq(posts.status, "published"),
      // Row-wise comparison matches the DESC feed ordering exactly. createdAt
      // is truncated to ms so it lines up with the cursor's toISOString()
      // precision — otherwise Postgres microseconds could skip a post at a
      // page boundary; ties then fall through to the exact id tiebreaker.
      sql`(${posts.pinned}, ${posts.publishedAt}, date_trunc('milliseconds', ${posts.createdAt}), ${posts.id}) < (${cursor.pinned}::boolean, ${publishedAt}::timestamp, ${cursor.createdAt}::timestamp, ${cursor.id}::text)`,
    ),
    orderBy: (p, { desc }) => [
      desc(p.pinned),
      desc(p.publishedAt),
      desc(p.createdAt),
      desc(p.id),
    ],
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)] },
    },
    limit: FEED_PAGE + 1,
  });
  return { posts: rows.slice(0, FEED_PAGE), hasNext: rows.length > FEED_PAGE };
}

/**
 * A single post. Pass includeHidden for the owner viewing drafts/scheduled.
 * Request-cached: generateMetadata and the page share one query.
 */
export const getPostById = cache(async (id: string, includeHidden = false) => {
  const post = await db.query.posts.findFirst({
    where: includeHidden
      ? eq(posts.id, id)
      : and(eq(posts.id, id), eq(posts.status, "published")),
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)] },
    },
  });
  return post ?? null;
});

/** Every post (any status) for the owner's Studio management view. */
export async function getOwnerPosts() {
  return db.query.posts.findMany({
    orderBy: (p, { desc }) => [desc(p.createdAt)],
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)], limit: 1 },
    },
  });
}

/** All published posts with their cover image — for the profile grid. */
export async function getProfileGrid() {
  return db.query.posts.findMany({
    where: eq(posts.status, "published"),
    orderBy: (p, { desc }) => [desc(p.pinned), desc(p.publishedAt), desc(p.createdAt)],
    columns: { id: true, type: true },
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)], limit: 1 },
    },
    limit: 90,
  });
}

export async function getPublishedCount() {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(posts)
    .where(eq(posts.status, "published"));
  return row?.n ?? 0;
}
