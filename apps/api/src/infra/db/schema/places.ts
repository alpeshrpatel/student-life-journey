import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Shared across users; holds no user identifier (06 §1). */
export const geocodeCache = sqliteTable("geocode_cache", {
  key: text("key").primaryKey(),
  payload: text("payload", { mode: "json" }).$type<unknown>().notNull(),
  fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});
