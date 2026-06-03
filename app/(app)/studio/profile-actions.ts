"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { profile, guestbook } from "@/db/schema";
import { getCurrentUser, requireOwner } from "@/lib/auth";
import { profileConfigSchema } from "@/lib/profile-config";
import { PROFILE_ID, getProfileConfig } from "@/lib/profile-queries";

type Result = { ok: true } | { ok: false; error: string };

export async function saveProfileConfig(raw: unknown): Promise<Result> {
  await requireOwner();
  const parsed = profileConfigSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid configuration",
    };
  }

  await db
    .insert(profile)
    .values({ id: PROFILE_ID, config: parsed.data })
    .onConflictDoUpdate({
      target: profile.id,
      set: { config: parsed.data, updatedAt: new Date() },
    });

  revalidatePath("/");
  revalidatePath("/studio");
  return { ok: true };
}

/** Owner kill-switch for live location sharing on the journey map. */
export async function setLocationSharing(enabled: boolean): Promise<Result> {
  await requireOwner();
  const current = await getProfileConfig();
  const next = { ...current, tracking: { sharing: enabled } };

  await db
    .insert(profile)
    .values({ id: PROFILE_ID, config: next })
    .onConflictDoUpdate({
      target: profile.id,
      set: { config: next, updatedAt: new Date() },
    });

  revalidatePath("/journey");
  revalidatePath("/studio");
  return { ok: true };
}

export async function addGuestbookEntry(body: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to sign the guestbook." };
  if (user.banned) return { ok: false, error: "Your account can't post." };

  const text = body.trim();
  if (!text) return { ok: false, error: "Write something first." };
  if (text.length > 1000) return { ok: false, error: "Too long." };

  // Light rate-limit: max 1 entry per user per 30s.
  const recent = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(guestbook)
    .where(
      sql`${guestbook.userId} = ${user.id} and ${guestbook.createdAt} > now() - interval '30 seconds'`,
    );
  if ((recent[0]?.n ?? 0) > 0) {
    return { ok: false, error: "Slow down a sec ✦" };
  }

  await db.insert(guestbook).values({ userId: user.id, body: text });
  revalidatePath("/");
  return { ok: true };
}

export async function deleteGuestbookEntry(id: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not allowed" };

  const entry = await db.query.guestbook.findFirst({
    where: eq(guestbook.id, id),
    columns: { id: true, userId: true },
  });
  if (!entry) return { ok: false, error: "Not found" };
  if (user.role !== "owner" && user.id !== entry.userId) {
    return { ok: false, error: "Not allowed" };
  }

  await db
    .update(guestbook)
    .set({ deletedAt: new Date() })
    .where(eq(guestbook.id, id));
  revalidatePath("/");
  return { ok: true };
}
