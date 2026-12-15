import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || "backend/.env" });
dotenv.config();

// Migrations must use Neon's direct connection, not the pooled one ("-pooler" host).
// The pooler hands connections between clients, which breaks the lock Prisma takes while
// migrating: a lock can be left behind and every later deploy times out (error P1002).
// The app itself keeps using the pooled DATABASE_URL (backend/src/config/db.js).
function migrationUrl(): string {
  if (process.env.DATABASE_URL_UNPOOLED) return process.env.DATABASE_URL_UNPOOLED;
  const pooled = process.env.DATABASE_URL;
  if (!pooled) throw new Error("DATABASE_URL must be configured");
  // Neon's direct host is the pooled host without "-pooler".
  return pooled.replace("-pooler.", ".");
}

export default defineConfig({
  schema: "backend/prisma/schema.prisma",
  migrations: {
    path: "backend/prisma/migrations"
  },
  datasource: {
    url: migrationUrl()
  }
});
