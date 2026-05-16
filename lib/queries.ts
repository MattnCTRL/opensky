import { db } from "@/db";
import { eq, and } from "drizzle-orm";
import { posts } from "@/db/schema";

const FEED_PAGE = 12;

export type FeedPost = Awaited<ReturnType<typeof getFeed>>[number];

/** Published posts for the public feed — pinned first, then newest. */
export async function getFeed(page = 0) {
  return db.query.posts.findMany({
    where: eq(posts.status, "published"),
    orderBy: (p, { desc }) => [desc(p.pinned), desc(p.publishedAt)],
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)] },
    },
    limit: FEED_PAGE,
    offset: page * FEED_PAGE,
  });
}

export async function hasNextFeedPage(page: number) {
  const rows = await db.query.posts.findMany({
    where: eq(posts.status, "published"),
    columns: { id: true },
    limit: 1,
    offset: (page + 1) * FEED_PAGE,
  });
  return rows.length > 0;
}

/** A single post. Pass includeHidden for the owner viewing drafts/scheduled. */
export async function getPostById(id: string, includeHidden = false) {
  const post = await db.query.posts.findFirst({
    where: includeHidden
      ? eq(posts.id, id)
      : and(eq(posts.id, id), eq(posts.status, "published")),
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)] },
    },
  });
  return post ?? null;
}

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
    orderBy: (p, { desc }) => [desc(p.pinned), desc(p.publishedAt)],
    columns: { id: true, type: true },
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)], limit: 1 },
    },
    limit: 90,
  });
}

/** A handful of recent posts with their cover — for the landing hero. */
export async function getLandingMedia(limit = 8) {
  return db.query.posts.findMany({
    where: eq(posts.status, "published"),
    orderBy: (p, { desc }) => [desc(p.publishedAt)],
    columns: { id: true, type: true },
    with: {
      media: { orderBy: (m, { asc }) => [asc(m.position)], limit: 1 },
    },
    limit,
  });
}

export async function getPublishedCount() {
  const rows = await db
    .select({ id: posts.id })
    .from(posts)
    .where(eq(posts.status, "published"));
  return rows.length;
}
