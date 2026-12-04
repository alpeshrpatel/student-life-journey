import type { HousingInputs, RiskKey } from "@slj/domain";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

export const housingOption = sqliteTable(
  "housing_option",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    inputs: text("inputs", { mode: "json" }).$type<HousingInputs>().notNull(), // minor units
    riskFlags: text("risk_flags", { mode: "json" }).$type<RiskKey[]>().notNull(),
    inputSource: text("input_source", { enum: ["MANUAL", "PASTE"] }).notNull(),
    monthlyTotalMinor: integer("monthly_total_minor").notNull(),
    moveInTotalMinor: integer("move_in_total_minor").notNull(),
    verdict: text("verdict", { enum: ["COMPATIBLE", "TIGHT", "OVER", "UNKNOWN"] }).notNull(),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("housing_option_user_idx").on(t.userId, t.archivedAt)],
);
