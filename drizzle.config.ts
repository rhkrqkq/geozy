import { mkdirSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit은 .env.local을 자동으로 읽지 않음
try {
  process.loadEnvFile(".env.local");
} catch {}

const url = process.env.DATABASE_URL ?? "file:data/geozy.db";
if (url.startsWith("file:")) mkdirSync("data", { recursive: true });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: { url, authToken: process.env.DATABASE_AUTH_TOKEN },
});
