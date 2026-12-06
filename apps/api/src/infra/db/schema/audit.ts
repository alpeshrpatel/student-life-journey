import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Append-only record of sensitive actions. No foreign key to `user` (entries outlive the
 * account) and no column that names a person: `user_ref` is a keyed hash of the user id.
 */
export const auditLog = sqliteTable(
  "audit_log",
  {
    id: text("id").primaryKey(),
    userRef: text("user_ref").notNull(),
    action: text("action", {
      enum: [
        "sign_in",
        "sign_out_everywhere",
        "data_exported",
        "account_deleted",
        "consent_changed",
        "account_linked",
        "account_unlinked",
      ],
    }).notNull(),
    meta: text("meta", { mode: "json" })
      .$type<Record<string, string | number | boolean>>()
      .notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("audit_user_ref_idx").on(t.userRef, t.createdAt)],
);
