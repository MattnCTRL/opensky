"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { del } from "@vercel/blob";
import { db } from "@/db";
import { posts, media as mediaTable } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import { createPostInput, updatePostInput } from "@/lib/validation";

type ActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

function postTypeFor(
  count: number,
  kinds: ("image" | "video")[],
): "photo" | "video" | "carousel" {
  if (count > 1) return "carousel";
  return kinds[0] === "video" ? "video" : "photo";
}

export async function createPost(raw: unknown): Promise<ActionResult> {
  await requireOwner();

  const parsed = createPostInput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid post" };
  }
  const input = parsed.data;

  const now = new Date();
  // A schedule time that passed while media uploaded in the background just
  // means "publish now" — exactly what the cron would do on its next tick.
  if (
    input.status === "scheduled" &&
    input.publishAt &&
    new Date(input.publishAt) <= now
  ) {
    input.status = "published";
    input.publishAt = undefined;
  }
  const publishedAt = input.status === "published" ? now : null;
  const publishAt =
    input.status === "scheduled" && input.publishAt
      ? new Date(input.publishAt)
      : null;

  // Retry idempotency: blob URLs are unique per upload (random suffix), so if
  // the first media URL is already attached to a post, that earlier call
  // committed and this is a retry whose response was lost.
  const existing = await db.query.media.findFirst({
    where: eq(mediaTable.url, input.media[0].url),
    columns: { postId: true },
  });
  if (existing) return { ok: true, id: existing.postId };

  // One transaction so a failed media insert can't leave an orphan post.
  const post = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(posts)
      .values({
        type: postTypeFor(
          input.media.length,
          input.media.map((m) => m.kind),
        ),
        caption: input.caption ?? null,
        location: input.location ?? null,
        status: input.status,
        publishedAt,
        publishAt,
      })
      .returning({ id: posts.id });

    await tx.insert(mediaTable).values(
      input.media.map((m, i) => ({
        postId: created.id,
        kind: m.kind,
        url: m.url,
        posterUrl: m.posterUrl ?? null,
        width: m.width ?? null,
        height: m.height ?? null,
        blurData: m.blurData ?? null,
        durationSec: m.durationSec ?? null,
        alt: m.alt ?? null,
        position: m.position ?? i,
      })),
    );
    return created;
  });

  revalidatePath("/feed");
  revalidatePath("/studio");
  return { ok: true, id: post.id };
}

export async function updatePost(raw: unknown): Promise<ActionResult> {
  await requireOwner();
  const parsed = updatePostInput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid update" };
  }
  const { id, caption, location } = parsed.data;
  await db
    .update(posts)
    .set({ caption: caption ?? null, location: location ?? null })
    .where(eq(posts.id, id));
  revalidatePath(`/p/${id}`);
  revalidatePath("/feed");
  revalidatePath("/studio");
  return { ok: true, id };
}

export async function setPostStatus(
  id: string,
  status: "draft" | "published" | "archived",
): Promise<ActionResult> {
  await requireOwner();
  const existing = await db.query.posts.findFirst({
    where: eq(posts.id, id),
    columns: { publishedAt: true },
  });
  await db
    .update(posts)
    .set({
      status,
      publishedAt:
        status === "published" && !existing?.publishedAt
          ? new Date()
          : undefined,
    })
    .where(eq(posts.id, id));
  revalidatePath("/feed");
  revalidatePath("/studio");
  revalidatePath(`/p/${id}`);
  return { ok: true, id };
}

export async function togglePin(id: string): Promise<ActionResult> {
  await requireOwner();
  const post = await db.query.posts.findFirst({
    where: eq(posts.id, id),
    columns: { pinned: true },
  });
  if (!post) return { ok: false, error: "Post not found" };
  await db
    .update(posts)
    .set({ pinned: !post.pinned })
    .where(eq(posts.id, id));
  revalidatePath("/feed");
  revalidatePath("/studio");
  return { ok: true, id };
}

export async function deletePost(id: string): Promise<ActionResult> {
  await requireOwner();

  const rows = await db.query.media.findMany({
    where: eq(mediaTable.postId, id),
    columns: { url: true, posterUrl: true },
  });

  await db.delete(posts).where(eq(posts.id, id));

  // Best-effort cleanup of Blob storage.
  const urls = rows
    .flatMap((r) => [r.url, r.posterUrl])
    .filter((u): u is string => !!u);
  if (urls.length) {
    try {
      await del(urls);
    } catch {
      /* orphaned blobs are harmless; ignore */
    }
  }

  revalidatePath("/feed");
  revalidatePath("/studio");
  return { ok: true };
}
