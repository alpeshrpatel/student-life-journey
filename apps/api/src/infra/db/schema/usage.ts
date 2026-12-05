import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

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

/** One row per model call: cost, latency and outcome. Never holds a prompt or a reply. */
export const aiCall = sqliteTable(
  "ai_call",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    task: text("task").notNull(),
    intent: text("intent"),
    topic: text("topic"),
    tier: text("tier", { enum: ["CHEAP", "STRONG"] }).notNull(),
    providerId: text("provider_id").notNull(),
    promptId: text("prompt_id").notNull(),
    promptVersion: integer("prompt_version").notNull(),
    inputTokens: integer("input_tokens").notNull(),
    outputTokens: integer("output_tokens").notNull(),
    costMicroUsd: integer("cost_micro_usd").notNull(),
    latencyMs: integer("latency_ms").notNull(),
    outcome: text("outcome", { enum: ["ok", "fallback", "blocked", "error"] }).notNull(),
    fallbackReason: text("fallback_reason"),
    guardrails: text("guardrails", { mode: "json" }).$type<string[]>().notNull(),
    budgetLevel: text("budget_level", { enum: ["NORMAL", "ECONOMY", "EXHAUSTED"] }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("ai_call_created_idx").on(t.createdAt)],
);
