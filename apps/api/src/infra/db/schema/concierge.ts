import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

/** One conversation per user. Messages hold redacted text only (06 §2). */
export const conversation = sqliteTable("conversation", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  summary: text("summary"),
  summarizedTurns: integer("summarized_turns").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const message = sqliteTable(
  "message",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["USER", "ASSISTANT"] }).notNull(),
    content: text("content").notNull(), // redacted text
    agent: text("agent"),
    intent: text("intent"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("message_conversation_created_idx").on(t.conversationId, t.createdAt)],
);
