import { createHash, randomBytes } from "node:crypto";
import { and, eq, like, lt } from "drizzle-orm";
import { db } from "@/db";
import { verificationTokens } from "@/db/schema";

/**
 * Sign-in handoff for the iPhone app. Google refuses to run its sign-in
 * inside an embedded web view, so the app signs in through the system
 * browser and then needs that session carried into its own web view, which
 * has a separate cookie store. The browser side receives a single-use code;
 * the app's web view exchanges it for a session of its own.
 *
 * Codes live in the Auth.js verification-token table under an `app:` prefix.
 * Only the SHA-256 of a code is stored, and a code is deleted when redeemed.
 */

const PREFIX = "app:";
/** Long enough for the redirect back into the app, and nothing more. */
const CODE_TTL_MS = 60 * 1000;

function hash(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export async function createHandoffCode(userId: string): Promise<string> {
  const raw = randomBytes(32).toString("base64url");
  await db
    .delete(verificationTokens)
    .where(
      and(
        like(verificationTokens.identifier, `${PREFIX}%`),
        lt(verificationTokens.expires, new Date()),
      ),
    );
  await db.insert(verificationTokens).values({
    identifier: PREFIX + userId,
    token: hash(raw),
    expires: new Date(Date.now() + CODE_TTL_MS),
  });
  return raw;
}

/** The user id a code was issued for, or null. The code is consumed either way. */
export async function redeemHandoffCode(raw: string): Promise<string | null> {
  if (!raw) return null;
  const [row] = await db
    .delete(verificationTokens)
    .where(eq(verificationTokens.token, hash(raw)))
    .returning({
      identifier: verificationTokens.identifier,
      expires: verificationTokens.expires,
    });
  if (!row?.identifier.startsWith(PREFIX)) return null;
  if (row.expires.getTime() < Date.now()) return null;
  return row.identifier.slice(PREFIX.length);
}
