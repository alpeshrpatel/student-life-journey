import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

export const plan = sqliteTable(
  "plan",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    summary: text("summary").notNull(),
    generatedBy: text("generated_by").notNull(), // "baseline" or "ai:<providerId>"
    trigger: text("trigger", {
      enum: [
        "onboarding",
        "manual",
        "arrival_date_changed",
        "housing_status_changed",
        "profile_changed",
        "enhancement",
      ],
    }).notNull(),
    contextHash: text("context_hash").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [uniqueIndex("plan_user_version_uq").on(t.userId, t.version)],
);

export const task = sqliteTable(
  "task",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    reason: text("reason"),
    priority: text("priority", { enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"] }).notNull(),
    phase: text("phase", {
      enum: ["BEFORE_ARRIVAL", "FIRST_24_HOURS", "FIRST_7_DAYS", "ONGOING"],
    }).notNull(),
    dayIndex: integer("day_index"), // 1–7 for FIRST_7_DAYS
    category: text("category", {
      enum: [
        "TRAVEL",
        "HOUSING",
        "CONNECTIVITY",
        "FOOD",
        "TRANSPORT",
        "MONEY",
        "SAFETY",
        "HEALTH",
        "DAILY_LIVING",
      ],
    }).notNull(),
    status: text("status", { enum: ["OPEN", "DONE", "DISMISSED"] }).notNull(),
    source: text("source", { enum: ["BASELINE", "AI", "USER"] }).notNull(),
    templateKey: text("template_key"), // stable key for BASELINE and AI tasks
    estimateMinutes: integer("estimate_minutes"),
    dueDate: text("due_date"), // YYYY-MM-DD
    sortOrder: integer("sort_order").notNull(),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [
    index("task_user_status_idx").on(t.userId, t.status),
    uniqueIndex("task_user_template_uq").on(t.userId, t.templateKey), // NULLs are distinct on SQLite and Postgres
  ],
);

/** A plan kept read-only after the destination changed (S-R2 past plans). At most 5 per user. */
export const pastPlan = sqliteTable(
  "past_plan",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    destination: text("destination").notNull(),
    arrivalDate: text("arrival_date").notNull(), // YYYY-MM-DD
    summary: text("summary").notNull(),
    /** JSON array of { title, phase, status, dueDate } for every task that was not dismissed. */
    tasksJson: text("tasks_json").notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("past_plan_user_idx").on(t.userId, t.archivedAt)],
);
