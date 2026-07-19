import { z } from "zod";

/**
 * Server-side environment, validated lazily so `next build` never crashes
 * when a secret is absent. Call getEnv() inside server code paths.
 */
const schema = z.object({
  DATABASE_URL: z.url(),
  AUTH_SECRET: z.string().min(1),
  AUTH_GOOGLE_ID: z.string().min(1),
  AUTH_GOOGLE_SECRET: z.string().min(1),
  /** The single Google account that gets owner powers. */
  OWNER_EMAIL: z.email(),
  /** Vercel Blob token — required from Phase 2 onward. */
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  /** Shared secret the phone GPS app must present to POST /api/track. */
  TRACK_INGEST_SECRET: z.string().optional(),
  /** Bearer secret Vercel Cron sends to /api/cron/publish. */
  CRON_SECRET: z.string().optional(),
  /** Resend API key for transactional email (password reset). */
  RESEND_API_KEY: z.string().optional(),
  /** From address for transactional email, e.g. "OpenSky <no-reply@…>". */
  EMAIL_FROM: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues
      .map((i) => i.path.join("."))
      .join(", ");
    throw new Error(
      `Invalid or missing environment variables: ${missing}. See .env.example.`,
    );
  }
  cached = parsed.data;
  return cached;
}

/** True when an email matches the configured owner (case-insensitive). */
export function isOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.toLowerCase() === getEnv().OWNER_EMAIL.toLowerCase();
}
