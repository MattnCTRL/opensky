import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";

export const dynamic = "force-dynamic";

/**
 * Flips due scheduled posts to published. Wired to a Vercel Cron in
 * vercel.json. Protected by CRON_SECRET (Vercel sends it as a Bearer token).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    secret &&
    request.headers.get("authorization") !== `Bearer ${secret}`
  ) {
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

  return NextResponse.json({ published: published.length });
}
