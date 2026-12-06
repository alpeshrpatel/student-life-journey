import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

/** What people tell us from inside the app. User content: exported and deleted with the account. */
export const feedback = sqliteTable(
  "feedback",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["problem", "idea", "praise", "source"] }).notNull(),
    message: text("message").notNull(),
    screen: text("screen"),
    appVersion: text("app_version").notNull(),
    platform: text("platform", { enum: ["web", "ios", "android"] }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("feedback_user_idx").on(t.userId, t.createdAt)],
);
