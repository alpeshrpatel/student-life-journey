import { and, eq, inArray, isNotNull, lt, notExists, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { Container } from "../composition/container.js";
import type { Db } from "../infra/db/client.js";
import { ownerDeletes } from "../infra/db/repositories/user-data-repository.js";
import {
  auditLog,
  conversation,
  geocodeCache,
  message,
  notification,
  outboxEvent,
  placeCache,
  session,
  user,
} from "../infra/db/schema/index.js";
import { consoleLogger as logger } from "../shared/logger.js";

const DAY = 24 * 60 * 60 * 1000;
/** Rows deleted per rule per run; the next run continues, so a run stays small (06 §8). */
export const RETENTION_BATCH = 500;
/** Guests are removed this long after their last session expired (session life is 30 days). */
export const GUEST_GRACE_DAYS = 90;
const GUESTS_PER_RUN = 100;

export interface RetentionRule {
  name: string;
  statements: (db: Db, now: number) => BatchItem<"sqlite">[];
}

/** `DELETE … WHERE rowid IN (SELECT rowid … LIMIT n)`: the same trick for every table. */
const limited = (table: string, condition: ReturnType<typeof sql>) =>
  sql`rowid in (select rowid from ${sql.raw(table)} where ${condition} limit ${RETENTION_BATCH})`;

/**
 * Binding retention values (06 §8). Outbox DONE rows, AI call logs, idempotency keys and daily
 * counters are cleaned by earlier steps in `scheduled.ts`; this list holds the rest.
 */
export const RETENTION_RULES: readonly RetentionRule[] = [
  {
    name: "messages_90d",
    statements: (db, now) => [
      db.delete(message).where(limited("message", sql`created_at < ${now - 90 * DAY}`)),
    ],
  },
  {
    // A conversation whose messages are all gone must not keep a summary of them.
    name: "conversation_summary_orphaned",
    statements: (db) => [
      db
        .update(conversation)
        .set({ summary: null })
        .where(
          and(
            isNotNull(conversation.summary),
            notExists(
              db
                .select({ one: sql`1` })
                .from(message)
                .where(eq(message.conversationId, conversation.id)),
            ),
          ),
        ),
    ],
  },
  {
    name: "outbox_failed_30d",
    statements: (db, now) => [
      db
        .delete(outboxEvent)
        .where(limited("outbox_event", sql`status = 'FAILED' and created_at < ${now - 30 * DAY}`)),
    ],
  },
  {
    name: "place_cache_expired",
    statements: (db, now) => [
      db.delete(placeCache).where(limited("place_cache", sql`expires_at < ${now}`)),
    ],
  },
  {
    name: "geocode_cache_expired",
    statements: (db, now) => [
      db.delete(geocodeCache).where(limited("geocode_cache", sql`expires_at < ${now}`)),
    ],
  },
  {
    name: "audit_12m",
    statements: (db, now) => [
      db.delete(auditLog).where(limited("audit_log", sql`created_at < ${now - 365 * DAY}`)),
    ],
  },
  {
    // Guests have no password to sign back in with, so once their session is gone their plan is
    // unreachable. They keep a grace period past session expiry, then everything is removed.
    name: "guests_inactive",
    statements: (db, now) => {
      const cutoff = now - GUEST_GRACE_DAYS * DAY;
      const guests = db
        .select({ id: user.id })
        .from(user)
        .where(
          and(
            eq(user.isAnonymous, true),
            notExists(
              db
                .select({ one: sql`1` })
                .from(session)
                .where(and(eq(session.userId, user.id), sql`${session.expiresAt} > ${cutoff}`)),
            ),
          ),
        )
        .orderBy(user.id)
        .limit(GUESTS_PER_RUN);
      return ownerDeletes(db, (column) => inArray(column, guests));
    },
  },
  {
    name: "notifications_90d",
    statements: (db, now) => [
      db.delete(notification).where(limited("notification", sql`created_at < ${now - 90 * DAY}`)),
    ],
  },
  {
    name: "sessions_expired_90d",
    statements: (db, now) => [
      db.delete(session).where(lt(session.expiresAt, new Date(now - GUEST_GRACE_DAYS * DAY))),
    ],
  },
];

export interface RetentionResult {
  name: string;
  deleted: number;
}

/** Runs every rule in one batch (one database call) and logs one line per rule. */
export async function runRetention(container: Container, now: number): Promise<RetentionResult[]> {
  const { db } = container;
  const plan = RETENTION_RULES.map((rule) => ({ rule, statements: rule.statements(db, now) }));
  const all = plan.flatMap((p) => p.statements);
  const [first, ...rest] = all;
  if (first === undefined) return [];
  const results = (await db.batch([first, ...rest])) as { meta?: { changes?: number } }[];
  let index = 0;
  const out: RetentionResult[] = [];
  for (const { rule, statements } of plan) {
    let deleted = 0;
    for (const _statement of statements) {
      void _statement;
      deleted += results[index]?.meta?.changes ?? 0;
      index += 1;
    }
    out.push({ name: rule.name, deleted });
    logger.log("info", { event: "retention", rule: rule.name, deleted });
  }
  return out;
}
