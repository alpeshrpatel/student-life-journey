import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Shared across users; holds no user identifier (06 §1). */
export const geocodeCache = sqliteTable("geocode_cache", {
  key: text("key").primaryKey(),
  payload: text("payload", { mode: "json" }).$type<unknown>().notNull(),
  fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

/** Search results per 0.01° cell, shared by everyone near it. Holds no user identifier. */
export const placeCache = sqliteTable(
  "place_cache",
  {
    provider: text("provider").notNull(),
    category: text("category").notNull(),
    cell: text("cell").notNull(),
    payload: text("payload", { mode: "json" }).$type<unknown>().notNull(),
    fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.category, t.cell] })],
);
