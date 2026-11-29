import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/modules/sync/infrastructure/sync-table.ts", "./src/modules/*/infrastructure/tables.ts"],
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgres://routine:routine@localhost:5432/routine" },
  strict: true,
});
