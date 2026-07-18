import { db } from "@/db";
import { eq } from "drizzle-orm";
import { profile } from "@/db/schema";
import {
  defaultProfileConfig,
  profileConfigSchema,
  type ProfileConfig,
} from "@/lib/profile-config";

export const PROFILE_ID = "singleton";

/**
 * The owner's profile config, always returned fully-populated. Stored JSON is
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
