import { defineConfig } from "drizzle-kit";
import path from "path";

const rawUrl = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;

if (!rawUrl) {
  throw new Error("NEON_DATABASE_URL must be set");
}

// Use unpooled endpoint for migrations (pooler doesn't support startup params)
const dbUrl = rawUrl.replace("-pooler.", ".");

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: {
    url: dbUrl,
  },
});
