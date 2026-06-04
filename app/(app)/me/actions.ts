"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { safeExternalUrl } from "@/lib/url";

type Result = { ok: true } | { ok: false; error: string };

const schema = z.object({
  name: z.string().trim().max(80).optional(),
  avatarUrl: z.string().trim().max(1000).optional(),
  link: z.string().trim().max(500).optional(),
});

/** Update the signed-in user's own profile. All fields optional; "" clears. */
export async function updateMyProfile(raw: unknown): Promise<Result> {
  const user = await requireUser("/me");
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { name, avatarUrl, link } = parsed.data;

  await db
    .update(users)
    .set({
      // empty string clears the field; undefined leaves it unchanged
      name: name === undefined ? undefined : name || null,
      avatarUrl:
        avatarUrl === undefined ? undefined : safeExternalUrl(avatarUrl),
      link: link === undefined ? undefined : safeExternalUrl(link),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/me");
  revalidatePath("/feed");
  return { ok: true };
}
