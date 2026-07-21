"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { comments, reactions, posts, users } from "@/db/schema";
import { getCurrentUser, requireOwner } from "@/lib/auth";
import { getPostLikers, type Liker } from "@/lib/social-queries";
import { commentInput } from "@/lib/validation";

type Result =
  | { ok: true; id?: string }
  | { ok: false; error: string };

const SIGN_IN = "Sign in to join the conversation.";
const BANNED = "Your account can't comment or react.";

/** The list of people who liked a post. Any signed-in, non-banned user. */
export async function listPostLikers(
  postId: string,
): Promise<{ ok: true; likers: Liker[] } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to see who liked this." };
  if (user.banned) return { ok: false, error: BANNED };
  if (typeof postId !== "string" || !postId) {
    return { ok: false, error: "Unknown post." };
  }
  const likers = await getPostLikers(postId);
  return { ok: true, likers };
}

export async function addComment(raw: unknown): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: SIGN_IN };
  if (user.banned) return { ok: false, error: BANNED };

  const parsed = commentInput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  }
  const { postId, body, parentId } = parsed.data;

  const post = await db.query.posts.findFirst({
    where: and(eq(posts.id, postId), eq(posts.status, "published")),
    columns: { id: true },
  });
  if (!post) return { ok: false, error: "Post not found" };

  // Threads are one level deep: a reply always attaches to the root comment.
  let rootParent: string | null = null;
  if (parentId) {
    const parent = await db.query.comments.findFirst({
      where: and(eq(comments.id, parentId), eq(comments.postId, postId)),
      columns: { id: true, parentId: true },
    });
    if (!parent) return { ok: false, error: "Comment not found" };
    rootParent = parent.parentId ?? parent.id;
  }

  const [row] = await db
    .insert(comments)
    .values({ postId, userId: user.id, body, parentId: rootParent })
    .returning({ id: comments.id });

  revalidatePath(`/p/${postId}`);
  revalidatePath("/feed");
  return { ok: true, id: row.id };
}

export async function deleteComment(commentId: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: SIGN_IN };

  const comment = await db.query.comments.findFirst({
    where: eq(comments.id, commentId),
    columns: { id: true, userId: true, postId: true },
  });
  if (!comment) return { ok: false, error: "Comment not found" };

  const allowed = user.role === "owner" || comment.userId === user.id;
  if (!allowed) return { ok: false, error: "Not allowed" };

  // Soft delete so the thread structure (replies) stays intact.
  await db
    .update(comments)
    .set({ deletedAt: new Date() })
    .where(eq(comments.id, commentId));

  revalidatePath(`/p/${comment.postId}`);
  return { ok: true };
}

export async function toggleLike(
  target: "post" | "comment",
  targetId: string,
  revalidate: string,
): Promise<Result & { liked?: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: SIGN_IN };
  if (user.banned) return { ok: false, error: BANNED };

  const existing = await db.query.reactions.findFirst({
    where: and(
      eq(reactions.userId, user.id),
      eq(reactions.target, target),
      eq(reactions.targetId, targetId),
    ),
    columns: { id: true },
  });

  let liked: boolean;
  if (existing) {
    await db.delete(reactions).where(eq(reactions.id, existing.id));
    liked = false;
  } else {
    await db
      .insert(reactions)
      .values({
        userId: user.id,
        target,
        targetId,
        type: "like",
      })
      .onConflictDoNothing(); // double-click race → no-op, never a 500
    liked = true;
  }

  revalidatePath(revalidate);
  return { ok: true, liked };
}

export async function setBanned(
  userId: string,
  banned: boolean,
): Promise<Result> {
  await requireOwner();
  const target = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { id: true, role: true },
  });
  if (!target) return { ok: false, error: "User not found" };
  if (target.role === "owner") {
    return { ok: false, error: "You can't ban yourself" };
  }

  await db.update(users).set({ banned }).where(eq(users.id, userId));
  revalidatePath("/studio");
  return { ok: true };
}
