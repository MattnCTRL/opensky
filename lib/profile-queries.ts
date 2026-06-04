import { db } from "@/db";
import { eq, desc, isNull } from "drizzle-orm";
import { profile, guestbook, posts } from "@/db/schema";
import {
  defaultProfileConfig,
  profileConfigSchema,
  type ProfileConfig,
} from "@/lib/profile-config";

export const PROFILE_ID = "singleton";

/**
 * The owner's Home config, always returned fully-populated. Stored JSON is
 * re-parsed through the schema so new fields backfill with defaults.
 */
export async function getProfileConfig(): Promise<ProfileConfig> {
  const row = await db.query.profile.findFirst({
    where: eq(profile.id, PROFILE_ID),
  });
  if (!row) return defaultProfileConfig();
  const parsed = profileConfigSchema.safeParse(row.config);
  return parsed.success ? parsed.data : defaultProfileConfig();
}

/** Published posts (id, caption, cover) for the Home posts wall. */
export async function getWallPosts(limit = 18) {
  return db.query.posts.findMany({
    where: eq(posts.status, "published"),
    orderBy: (p, { desc: d }) => [d(p.pinned), d(p.publishedAt)],
    columns: { id: true, caption: true, type: true },
    with: { media: { orderBy: (m, { asc }) => [asc(m.position)], limit: 1 } },
    limit,
  });
}

export async function getGuestbook(limit = 100) {
  return db.query.guestbook.findMany({
    where: isNull(guestbook.deletedAt),
    orderBy: [desc(guestbook.createdAt)],
    limit,
    with: {
      author: {
        columns: {
          id: true,
          name: true,
          image: true,
          avatarUrl: true,
          link: true,
        },
      },
    },
  });
}
