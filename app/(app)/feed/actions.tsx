"use server";

import type * as React from "react";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getFeedAfter, feedCursorFor, type FeedCursor } from "@/lib/queries";
import { getPostEngagement } from "@/lib/social-queries";
import { PostCard } from "@/components/feed/post-card";

const cursorInput = z.object({
  pinned: z.boolean(),
  publishedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  id: z.string().min(1).max(64),
});

/**
 * Returns one server-rendered feed page after `cursor` for the infinite
 * scroller. Rendering happens here so PostCard stays a Server Component.
 */
export async function loadFeedAfter(rawCursor: FeedCursor): Promise<{
  nodes: React.ReactNode;
  hasNext: boolean;
  nextCursor: FeedCursor | null;
}> {
  const user = await requireUser("/feed");
  const parsed = cursorInput.safeParse(rawCursor);
  if (!parsed.success) return { nodes: null, hasNext: false, nextCursor: null };

  const { posts, hasNext } = await getFeedAfter(parsed.data);
  const engagement = await getPostEngagement(
    posts.map((p) => p.id),
    user.id,
  );
  const canInteract = !user.banned;

  return {
    nodes: posts.map((post) => (
      <PostCard
        key={post.id}
        post={post}
        engagement={
          engagement.get(post.id) ?? {
            comments: 0,
            likes: 0,
            viewerLiked: false,
          }
        }
        canInteract={canInteract}
      />
    )),
    hasNext,
    nextCursor: posts.length
      ? feedCursorFor(posts[posts.length - 1])
      : null,
  };
}
