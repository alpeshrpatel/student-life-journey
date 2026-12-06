import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth.js";

export const profile = sqliteTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  displayName: text("display_name"),
  contactEmail: text("contact_email"), // optional, for "Email me my plan"; not a sign-in
  locale: text("locale").notNull(), // default "en" set in code
  currency: text("currency").notNull(), // ISO 4217, default "USD"
  units: text("units", { enum: ["metric", "imperial"] }).notNull(),
  analyticsConsent: text("analytics_consent", {
    enum: ["unset", "granted", "denied"],
  }).notNull(),
  ageConfirmedAt: integer("age_confirmed_at", { mode: "timestamp_ms" }),
  termsVersion: text("terms_version"),
  privacyVersion: text("privacy_version"),
  /** UTC date (YYYY-MM-DD) the reminder scan last looked at this person. */
  reminderCheckedOn: text("reminder_checked_on"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
