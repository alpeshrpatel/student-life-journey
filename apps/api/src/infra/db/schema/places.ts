import { integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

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

/** A place a person chose to keep. Stored as received (06 §2); at most 50 per user. */
export const savedPlace = sqliteTable(
  "saved_place",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    externalId: text("external_id").notNull(),
    name: text("name").notNull(),
    category: text("category", {
      enum: ["GROCERY", "PHARMACY", "HEALTHCARE", "TRANSIT", "LAUNDRY"],
    }).notNull(),
    address: text("address").notNull(),
    lat: real("lat").notNull(),
    lng: real("lng").notNull(),
    savedAt: integer("saved_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [uniqueIndex("saved_place_user_ext_uq").on(t.userId, t.provider, t.externalId)],
);
