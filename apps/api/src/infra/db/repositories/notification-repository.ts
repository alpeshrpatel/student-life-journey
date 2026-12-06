import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type {
  NotificationRepository,
  NotificationRow,
} from "../../../modules/notifications/notification-service.js";
import type { Db } from "../client.js";
import { notification } from "../schema/index.js";

/** D1 allows 100 bound values in a statement; stay well under it. */
const CHUNK = 90;

export class DrizzleNotificationRepository implements NotificationRepository {
  constructor(private readonly db: Db) {}

  async insertIfNew(row: NotificationRow): Promise<boolean> {
    const inserted = await this.db
      .insert(notification)
      .values({
        ...row,
        readAt: null,
        createdAt: new Date(row.createdAt),
      })
      .onConflictDoNothing({ target: [notification.userId, notification.key] })
      .returning({ id: notification.id });
    return inserted.length > 0;
  }

  async list(userId: string, limit: number) {
    const [rows, unread] = await this.db.batch([
      this.db
        .select()
        .from(notification)
        .where(eq(notification.userId, userId))
        .orderBy(desc(notification.createdAt), desc(notification.id))
        .limit(limit),
      this.db
        .select({ n: sql<number>`count(*)` })
        .from(notification)
        .where(and(eq(notification.userId, userId), isNull(notification.readAt))),
    ]);
    return {
      rows: rows.map((r) => ({
        ...r,
        readAt: r.readAt === null ? null : r.readAt.getTime(),
        createdAt: r.createdAt.getTime(),
      })),
      unread: unread[0]?.n ?? 0,
    };
  }

  async markRead(userId: string, id: string, now: number): Promise<boolean> {
    const owned = and(eq(notification.id, id), eq(notification.userId, userId));
    const [, found] = await this.db.batch([
      this.db
        .update(notification)
        .set({ readAt: new Date(now) })
        .where(and(owned, isNull(notification.readAt))),
      this.db.select({ id: notification.id }).from(notification).where(owned),
    ]);
    return found.length > 0;
  }

  async markAllRead(userId: string, now: number): Promise<void> {
    await this.db
      .update(notification)
      .set({ readAt: new Date(now) })
      .where(and(eq(notification.userId, userId), isNull(notification.readAt)));
  }

  async keysFor(userIds: string[]): Promise<Map<string, string[]>> {
    const out = new Map<string, string[]>();
    for (let i = 0; i < userIds.length; i += CHUNK) {
      const chunk = userIds.slice(i, i + CHUNK);
      const rows = await this.db
        .select({ userId: notification.userId, key: notification.key })
        .from(notification)
        .where(inArray(notification.userId, chunk));
      for (const r of rows) out.set(r.userId, [...(out.get(r.userId) ?? []), r.key]);
    }
    return out;
  }
}
