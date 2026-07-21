import { db } from "@/db";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { comments, reactions, users } from "@/db/schema";

export type CommentNode = {
  id: string;
  body: string | null;
  createdAt: Date;
  deleted: boolean;
  author: {
    id: string;
    name: string | null;
    image: string | null;
    avatarUrl: string | null;
    link: string | null;
    banned: boolean;
    role: "owner" | "friend";
  };
  likeCount: number;
  viewerLiked: boolean;
  replies: CommentNode[];
};

export type PostEngagement = {
  comments: number;
  likes: number;
  viewerLiked: boolean;
};

export type Liker = {
  id: string;
  name: string | null;
  image: string | null;
  avatarUrl: string | null;
  link: string | null;
  likedAt: Date;
};

/** The people who liked a post, most recent first. */
export async function getPostLikers(
  postId: string,
  limit = 200,
): Promise<Liker[]> {
  return db
    .select({
      id: users.id,
      name: users.name,
      image: users.image,
      avatarUrl: users.avatarUrl,
      link: users.link,
      likedAt: reactions.createdAt,
    })
    .from(reactions)
    .innerJoin(users, eq(reactions.userId, users.id))
    .where(and(eq(reactions.target, "post"), eq(reactions.targetId, postId)))
    .orderBy(desc(reactions.createdAt))
    .limit(limit);
}

async function likeAggregate(
  target: "post" | "comment",
  ids: string[],
  viewerId?: string,
) {
  if (ids.length === 0) {
    return { counts: new Map<string, number>(), liked: new Set<string>() };
  }
  const countRows = await db
    .select({
      targetId: reactions.targetId,
      count: sql<number>`count(*)::int`,
    })
    .from(reactions)
    .where(
      and(eq(reactions.target, target), inArray(reactions.targetId, ids)),
    )
    .groupBy(reactions.targetId);

  const counts = new Map(countRows.map((r) => [r.targetId, r.count]));

  let liked = new Set<string>();
  if (viewerId) {
    const likedRows = await db
      .select({ targetId: reactions.targetId })
      .from(reactions)
      .where(
        and(
          eq(reactions.target, target),
          eq(reactions.userId, viewerId),
          inArray(reactions.targetId, ids),
        ),
      );
    liked = new Set(likedRows.map((r) => r.targetId));
  }
  return { counts, liked };
}

/** Threaded comments (one level deep) for a post, newest threads last. */
export async function getThread(
  postId: string,
  viewerId?: string,
): Promise<CommentNode[]> {
  const rows = await db.query.comments.findMany({
    where: eq(comments.postId, postId),
    orderBy: (c, { asc }) => [asc(c.createdAt)],
    with: {
      author: {
        columns: {
          id: true,
          name: true,
          image: true,
          avatarUrl: true,
          link: true,
          banned: true,
          role: true,
        },
      },
    },
  });

  const { counts, liked } = await likeAggregate(
    "comment",
    rows.map((r) => r.id),
    viewerId,
  );

  const toNode = (r: (typeof rows)[number]): CommentNode => ({
    id: r.id,
    body: r.deletedAt ? null : r.body,
    createdAt: r.createdAt,
    deleted: !!r.deletedAt,
    author: r.author,
    likeCount: counts.get(r.id) ?? 0,
    viewerLiked: liked.has(r.id),
    replies: [],
  });

  const byId = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];
  for (const r of rows) {
    const node = toNode(r);
    byId.set(r.id, node);
    if (r.parentId) byId.get(r.parentId)?.replies.push(node);
    else roots.push(node);
  }
  // Drop deleted comments that have no surviving replies.
  return roots.filter((n) => !n.deleted || n.replies.length > 0);
}

/** Like + comment counts (and viewer's like state) for a set of posts. */
export async function getPostEngagement(
  postIds: string[],
  viewerId?: string,
): Promise<Map<string, PostEngagement>> {
  const result = new Map<string, PostEngagement>();
  if (postIds.length === 0) return result;

  const commentRows = await db
    .select({
      postId: comments.postId,
      count: sql<number>`count(*)::int`,
    })
    .from(comments)
    .where(
      and(inArray(comments.postId, postIds), isNull(comments.deletedAt)),
    )
    .groupBy(comments.postId);
  const commentCounts = new Map(
    commentRows.map((r) => [r.postId, r.count]),
  );

  const { counts, liked } = await likeAggregate("post", postIds, viewerId);

  for (const id of postIds) {
    result.set(id, {
      comments: commentCounts.get(id) ?? 0,
      likes: counts.get(id) ?? 0,
      viewerLiked: liked.has(id),
    });
  }
  return result;
}

/** Recent comments across all posts, for the moderation dashboard. */
export async function getRecentComments(limit = 50) {
  return db.query.comments.findMany({
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    limit,
    with: {
      author: {
        columns: {
          id: true,
          name: true,
          image: true,
          banned: true,
          role: true,
        },
      },
      post: { columns: { id: true } },
    },
  });
}

export async function getBannedUsers() {
  return db.query.users.findMany({
    where: eq(users.banned, true),
    columns: { id: true, name: true, image: true, email: true },
    orderBy: (u, { asc }) => [asc(u.name)],
  });
}
