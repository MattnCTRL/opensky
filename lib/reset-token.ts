import { randomBytes, createHash } from "node:crypto";

/**
 * Password-reset tokens: a high-entropy random value goes in the emailed
 * link; only its SHA-256 hash is stored, so the database never holds a
 * usable token. Lookup hashes the presented token and matches on the hash.
 */

export function generateResetToken(): { raw: string; hash: string } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashResetToken(raw) };
}

export function hashResetToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

/** One hour — long enough to act on the email, short enough to limit risk. */
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
