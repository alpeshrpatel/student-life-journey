import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

/** Reminders shown in the bell. One row per person per reminder key, so a retry never repeats one. */
export const notification = sqliteTable(
  "notification",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    actionUrl: text("action_url").notNull(),
    readAt: integer("read_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [
    uniqueIndex("notification_user_key_uq").on(t.userId, t.key),
    index("notification_user_created_idx").on(t.userId, t.createdAt),
  ],
);

/**
 * The day each person last had their reminder turn. A table of its own, not a column on `profile`,
 * so a pull-request preview running new code on the live database keeps working before this
 * migration is applied: only the reminder scan touches it.
 */
export const reminderScan = sqliteTable("reminder_scan", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  checkedOn: text("checked_on").notNull(),
});
