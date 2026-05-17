import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { getEnv } from "@/lib/env";

/**
 * The Auth.js Drizzle adapter detects the driver via `instanceof` at import
 * time, so `db` must be a real Drizzle instance — not a lazy proxy.
 *
 * To keep `next build` working before secrets exist, we fall back to a
 * placeholder connection string *only during the build phase*. postgres-js
 * connects lazily, so no query runs then (page-data collection just
 * constructs the adapter). At runtime the real DATABASE_URL is always
 * present, or we throw loudly.
 */
const BUILD_PLACEHOLDER = "postgresql://build:build@localhost:5432/build";

function connectionString(): string {
  try {
    return getEnv().DATABASE_URL;
  } catch (err) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return BUILD_PLACEHOLDER;
    }
    throw err;
  }
}

// Serverless-tuned for Supabase's Supavisor TRANSACTION pooler (port 6543):
// - prepare:false   → transaction mode doesn't support prepared statements
// - max:1           → each serverless instance holds at most one connection,
//                      so we never exhaust the pooler's client limit
// - short timeouts   → don't pin idle connections across invocations
const client = postgres(connectionString(), {
  prepare: false,
  max: 1,
  idle_timeout: 20,
  connect_timeout: 15,
});

export const db = drizzle(client, { schema, casing: "snake_case" });

export { schema };
