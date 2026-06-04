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

type Result = { ok: true } | { ok: false; error: string };

const signInSchema = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
});

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Tell us your name.").max(80),
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters."),
});

export async function signInWithPassword(
  input: { email: string; password: string },
  callbackUrl?: string,
): Promise<Result> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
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
  input: { name: string; email: string; password: string },
  callbackUrl?: string,
): Promise<Result> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const email = parsed.data.email.toLowerCase();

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
