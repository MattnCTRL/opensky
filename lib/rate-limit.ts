import { headers } from "next/headers";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const QUARTER_HOUR = 15 * MINUTE;

/**
 * The caller's address as set by the hosting edge. Vercel overwrites
 * `x-forwarded-for`, so the first entry cannot be supplied by the client.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

/**
 * Count one attempt against `key` and report whether it is still within
 * `limit` for the current fixed window. A database failure allows the
 * attempt: losing the counter must not lock real people out.
 */
export async function withinLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  try {
    const [row] = await db
      .insert(rateLimits)
      .values({ key, windowStart })
      .onConflictDoUpdate({
        target: [rateLimits.key, rateLimits.windowStart],
        set: { count: sql`${rateLimits.count} + 1` },
      })
      .returning({ count: rateLimits.count });
    return (row?.count ?? 1) <= limit;
  } catch (err) {
    console.error("[rate-limit] counter failed", err);
    return true;
  }
}

/** True only when every limit still has room. Every limit is counted. */
export async function withinLimits(
  limits: Array<[key: string, limit: number, windowMs: number]>,
): Promise<boolean> {
  const results = await Promise.all(
    limits.map(([key, limit, windowMs]) => withinLimit(key, limit, windowMs)),
  );
  return results.every(Boolean);
}

/** Drop counters whose window ended more than two days ago. */
export async function pruneRateLimits(): Promise<void> {
  await db
    .delete(rateLimits)
    .where(lt(rateLimits.windowStart, new Date(Date.now() - 2 * DAY)));
}
