import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { pruneRateLimits } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * Flips due scheduled posts to published. Wired to a Vercel Cron in
 * vercel.json. Protected by CRON_SECRET (Vercel sends it as a Bearer token).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  // With a secret set, require the Bearer token. Without one, only allow
  // outside production so a misconfigured prod deploy fails closed (Vercel
  // injects CRON_SECRET automatically when a cron is configured).
  const authed = secret
    ? request.headers.get("authorization") === `Bearer ${secret}`
    : process.env.NODE_ENV !== "production";
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const published = await db
    .update(posts)
    .set({ status: "published", publishedAt: now })
    .where(and(eq(posts.status, "scheduled"), lte(posts.publishAt, now)))
    .returning({ id: posts.id });

  if (published.length > 0) {
    revalidatePath("/feed");
    revalidatePath("/");
  }

  await pruneRateLimits();

  return NextResponse.json({ published: published.length });
}
