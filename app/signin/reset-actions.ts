"use server";

import { after } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { isOwnerEmail } from "@/lib/env";
import { siteConfig } from "@/lib/site-config";
import { sendPasswordResetEmail } from "@/lib/email";
import {
  generateResetToken,
  hashResetToken,
  RESET_TOKEN_TTL_MS,
} from "@/lib/reset-token";
import { checkBotId } from "botid/server";
import { clientIp, withinLimits, DAY, HOUR } from "@/lib/rate-limit";

type Result = { ok: true } | { ok: false; error: string };

const requestSchema = z.object({ email: z.email() });
const resetSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Use at least 8 characters."),
});

/** Max reset emails per account per window, to stop inbox flooding. */
const MAX_PER_WINDOW = 3;
const WINDOW_MS = 15 * 60 * 1000;

function baseUrl(): string {
  // AUTH_URL is the canonical deploy URL in production; fall back to the
  // configured site URL so emailed links are always absolute + correct.
  return (process.env.AUTH_URL ?? siteConfig.url).replace(/\/$/, "");
}

/**
 * Start a password reset. Always returns a generic success so the endpoint
 * can't be used to discover which emails have accounts. A real email is only
 * sent for a non-owner account that actually has a password set.
 */
export async function requestPasswordReset(input: {
  email: string;
}): Promise<Result> {
  const parsed = requestSchema.safeParse(input);
  // Even on invalid input we return the same generic response.
  if (!parsed.success) return { ok: true };

  const email = parsed.data.email.toLowerCase();

  // Refused requests get the same generic response as accepted ones.
  const { isBot } = await checkBotId();
  if (isBot) return { ok: true };
  const allowed = await withinLimits([
    [`reset:ip:${await clientIp()}`, 3, HOUR],
    ["reset:all", 20, DAY],
  ]);
  if (!allowed) return { ok: true };

  // Owner authenticates via Google only — never issue a password reset for it.
  if (!isOwnerEmail(email)) {
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
      columns: { id: true, name: true, passwordHash: true },
    });

    // Only credential accounts (those with a password) can reset. Google-only
    // accounts have no password to reset.
    if (user?.passwordHash) {
      const [recent] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(passwordResetTokens)
        .where(
          and(
            eq(passwordResetTokens.userId, user.id),
            gt(
              passwordResetTokens.createdAt,
              new Date(Date.now() - WINDOW_MS),
            ),
          ),
        );

      if ((recent?.n ?? 0) < MAX_PER_WINDOW) {
        const { raw, hash } = generateResetToken();
        await db.insert(passwordResetTokens).values({
          userId: user.id,
          tokenHash: hash,
          expires: new Date(Date.now() + RESET_TOKEN_TTL_MS),
        });
        const resetUrl = `${baseUrl()}/reset-password/${raw}`;
        const name = user.name;
        // Send AFTER the response is returned. The Resend round-trip is the
        // one slow, account-dependent step, so awaiting it inline would let an
        // attacker distinguish real accounts by response latency (CWE-208).
        after(async () => {
          await sendPasswordResetEmail(email, name, resetUrl);
        });
      }
    }
  }

  return { ok: true };
}

/**
 * Complete a reset: verify the token, set the new password, stamp
 * passwordChangedAt (invalidating older sessions), and delete every reset
 * token for that user so the link can't be reused.
 */
export async function resetPassword(input: {
  token: string;
  password: string;
}): Promise<Result> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  if (!(await withinLimits([[`reset-use:ip:${await clientIp()}`, 10, HOUR]]))) {
    return {
      ok: false,
      error: "Too many attempts. Wait a few minutes and try again.",
    };
  }

  const tokenHash = hashResetToken(parsed.data.token);
  const row = await db.query.passwordResetTokens.findFirst({
    where: eq(passwordResetTokens.tokenHash, tokenHash),
    columns: { id: true, userId: true, expires: true },
  });

  const invalid = {
    ok: false as const,
    error: "This reset link is invalid or has expired. Request a new one.",
  };
  if (!row) return invalid;
  if (row.expires.getTime() < Date.now()) {
    // Clean up the dead token.
    await db
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.id, row.id));
    return invalid;
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, passwordChangedAt: new Date() })
      .where(eq(users.id, row.userId));
    // Single use + invalidate any other outstanding links for this user.
    await tx
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.userId, row.userId));
  });

  return { ok: true };
}

/**
 * Lightweight check used by the reset page to show an "expired link" state
 * up front without consuming the token.
 */
export async function isResetTokenValid(token: string): Promise<boolean> {
  if (!token) return false;
  const row = await db.query.passwordResetTokens.findFirst({
    where: eq(passwordResetTokens.tokenHash, hashResetToken(token)),
    columns: { expires: true },
  });
  return !!row && row.expires.getTime() >= Date.now();
}
