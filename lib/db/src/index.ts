import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

const rawUrl = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;

if (!rawUrl) {
  throw new Error("NEON_DATABASE_URL must be set.");
}

// Neon pooler doesn't support startup parameters.
// Use the unpooled (direct) endpoint by removing "-pooler" from the hostname.
const connectionString = rawUrl.replace("-pooler.", ".");

export const pool = new Pool({ connectionString });
export const db = drizzle(pool, { schema });

export * from "./schema";
