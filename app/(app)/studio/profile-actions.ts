"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { profile } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import { PROFILE_ID, getProfileConfig } from "@/lib/profile-queries";

type Result = { ok: true } | { ok: false; error: string };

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
