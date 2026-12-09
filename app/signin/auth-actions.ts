"use server";

import { AuthError } from "next-auth";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { signIn } from "@/auth";
import { hashPassword } from "@/lib/password";
import { isOwnerEmail } from "@/lib/env";
import { safeCallback } from "@/lib/safe-callback";
import { checkBotId } from "botid/server";
import {
  clientIp,
  withinLimits,
  DAY,
  HOUR,
  QUARTER_HOUR,
} from "@/lib/rate-limit";

type Result = { ok: true } | { ok: false; error: string };

const signInSchema = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
});

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Tell us your name.").max(80),
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters."),
  /** Hidden from people; only an automated form-filler completes it. */
  website: z.string().optional(),
});

const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
const NOT_VERIFIED =
  "We couldn't confirm this request came from a browser. Reload and try again, or continue with Google.";

export async function signInWithPassword(
  input: { email: string; password: string },
  callbackUrl?: string,
): Promise<Result> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const signInEmail = parsed.data.email.toLowerCase();
  const allowed = await withinLimits([
    [`signin:ip:${await clientIp()}`, 10, QUARTER_HOUR],
    [`signin:email:${signInEmail}`, 10, QUARTER_HOUR],
  ]);
  if (!allowed) return { ok: false, error: TOO_MANY };

  try {
    await signIn("credentials", {
      email: signInEmail,
      password: parsed.data.password,
      redirectTo: safeCallback(callbackUrl),
    });
    return { ok: true };
  } catch (error) {
    // A successful signIn throws a redirect — let it propagate.
    if (error instanceof AuthError) {
      return { ok: false, error: "Wrong email or password." };
    }
    throw error;
  }
}

export async function signUpWithPassword(
  input: { name: string; email: string; password: string; website?: string },
  callbackUrl?: string,
): Promise<Result> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const email = parsed.data.email.toLowerCase();

  if (parsed.data.website) return { ok: false, error: NOT_VERIFIED };
  const { isBot } = await checkBotId();
  if (isBot) return { ok: false, error: NOT_VERIFIED };

  // Per-address and site-wide ceilings: this is a small private site, so a
  // burst of new accounts is never legitimate.
  const allowed = await withinLimits([
    [`signup:ip:${await clientIp()}`, 3, HOUR],
    ["signup:all", 20, DAY],
  ]);
  if (!allowed) return { ok: false, error: TOO_MANY };

  // The owner signs in with Google; block claiming the owner email by password.
  if (isOwnerEmail(email)) {
    return { ok: false, error: "This email can't be used to create an account." };
  }

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: { id: true },
  });
  if (existing) {
    return {
      ok: false,
      error: "That email already has an account. Sign in instead.",
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  try {
    await db.insert(users).values({
      name: parsed.data.name,
      email,
      passwordHash,
      role: "friend",
    });
  } catch {
    // Unique-violation race (two concurrent signups for the same email).
    return {
      ok: false,
      error: "That email already has an account. Sign in instead.",
    };
  }

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirectTo: safeCallback(callbackUrl),
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      // Account was created; just send them to sign in.
      return { ok: false, error: "Account created. Please sign in." };
    }
    throw error;
  }
}
