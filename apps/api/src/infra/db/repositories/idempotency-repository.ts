import { and, eq, lt } from "drizzle-orm";
import type {
  IdempotencyRecord,
  IdempotencyRepository,
} from "../../../modules/idempotency/ports.js";
import type { Db } from "../client.js";
import { idempotencyKey } from "../schema/index.js";

export class DrizzleIdempotencyRepository implements IdempotencyRepository {
  constructor(private readonly db: Db) {}

  async find(userId: string, key: string): Promise<IdempotencyRecord | null> {
    const rows = await this.db
      .select()
      .from(idempotencyKey)
      .where(and(eq(idempotencyKey.userId, userId), eq(idempotencyKey.key, key)))
      .limit(1);
    const row = rows[0];
    return row === undefined ? null : { ...row, createdAt: row.createdAt.getTime() };
  }

  async save(record: IdempotencyRecord): Promise<void> {
    await this.db
      .insert(idempotencyKey)
      .values({ ...record, createdAt: new Date(record.createdAt) })
      .onConflictDoNothing();
  }

  async deleteOlderThan(before: number): Promise<number> {
    const result = await this.db
      .delete(idempotencyKey)
      .where(lt(idempotencyKey.createdAt, new Date(before)));
    return result.meta.changes;
  }
}
