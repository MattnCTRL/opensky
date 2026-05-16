import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";
import { getEnv } from "@/lib/env";

/**
 * The Auth.js Drizzle adapter detects the driver via `instanceof` at import
 * time, so `db` must be a real Drizzle instance — not a lazy proxy.
 *
 * To keep `next build` working before secrets exist, we fall back to a
 * placeholder connection string *only during the build phase*. No queries
 * run then (page-data collection just constructs the adapter). At runtime
 * the real DATABASE_URL is always present, or we throw loudly.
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

const sql = neon(connectionString());

export const db = drizzle(sql, { schema, casing: "snake_case" });

export { schema };
