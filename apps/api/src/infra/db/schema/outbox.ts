import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const outboxEvent = sqliteTable(
  "outbox_event",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    payload: text("payload", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
    userId: text("user_id"),
    status: text("status", { enum: ["PENDING", "PROCESSING", "DONE", "FAILED"] }).notNull(),
    attempts: integer("attempts").notNull(),
    availableAt: integer("available_at", { mode: "timestamp_ms" }).notNull(),
    lastError: text("last_error"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    processedAt: integer("processed_at", { mode: "timestamp_ms" }),
  },
  (t) => [index("outbox_status_available_idx").on(t.status, t.availableAt)],
);
