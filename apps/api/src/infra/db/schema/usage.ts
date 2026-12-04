import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const usageCounter = sqliteTable(
  "usage_counter",
  {
    subject: text("subject").notNull(), // user id, or "global"
    period: text("period").notNull(), // "YYYY-MM-DD" (UTC day) or "YYYY-MM"
    key: text("key").notNull(), // see 03_ARCHITECTURE.md §13
    value: integer("value").notNull(),
  },
  (t) => [primaryKey({ columns: [t.subject, t.period, t.key] })],
);
