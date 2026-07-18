import { z } from "zod";

export const mediaInput = z.object({
  url: z.url(),
  kind: z.enum(["image", "video"]),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  blurData: z.string().max(4000).optional(),
  posterUrl: z.url().optional(),
  durationSec: z.number().int().nonnegative().optional(),
  alt: z.string().max(500).optional(),
  position: z.number().int().nonnegative(),
});

export type MediaInput = z.infer<typeof mediaInput>;

export const createPostInput = z
  .object({
    caption: z.string().max(5000).optional(),
    location: z.string().max(200).optional(),
    status: z.enum(["draft", "published", "scheduled"]).default("published"),
    /** ISO string; required when status === "scheduled". */
    publishAt: z.iso.datetime().optional(),
    media: z.array(mediaInput).min(1).max(10),
  })
  .refine(
    (v) => v.status !== "scheduled" || !!v.publishAt,
    { message: "A scheduled post needs a date/time.", path: ["publishAt"] },
  );
// No "must be in the future" refine here: with background uploads, createPost
// runs after the upload finishes, which can legitimately be past a near-term
// schedule time. The composer checks at enqueue time; createPost clamps a
// stale schedule to immediate publish (same as the cron would do).

export type CreatePostInput = z.infer<typeof createPostInput>;

export const updatePostInput = z.object({
  id: z.string().min(1),
  caption: z.string().max(5000).optional(),
  location: z.string().max(200).optional(),
});

export type UpdatePostInput = z.infer<typeof updatePostInput>;

export const commentInput = z.object({
  postId: z.string().min(1),
  body: z.string().trim().min(1, "Say something").max(2000),
  parentId: z.string().min(1).optional(),
});

export type CommentInput = z.infer<typeof commentInput>;
