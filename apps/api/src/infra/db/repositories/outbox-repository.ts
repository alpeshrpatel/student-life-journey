import { and, asc, eq, lte, sql } from "drizzle-orm";
import type {
  NewOutboxRecord,
  OutboxRecord,
  OutboxRepository,
} from "../../../modules/events/ports.js";
import type { Db } from "../client.js";
import { outboxEvent } from "../schema/index.js";
import { asDbUnitOfWork, type UnitOfWork } from "../unit-of-work.js";

type Row = typeof outboxEvent.$inferSelect;

function toRecord(row: Row): OutboxRecord {
  return {
    id: row.id,
    type: row.type,
    payload: row.payload,
    userId: row.userId,
    status: row.status,
    attempts: row.attempts,
    availableAt: row.availableAt.getTime(),
    createdAt: row.createdAt.getTime(),
  };
}

export class DrizzleOutboxRepository implements OutboxRepository {
  constructor(private readonly db: Db) {}

  add(uow: UnitOfWork, record: NewOutboxRecord): void {
    asDbUnitOfWork(uow).add(
      this.db.insert(outboxEvent).values({
        ...record,
        status: "PENDING",
        attempts: 0,
        availableAt: new Date(record.availableAt),
        createdAt: new Date(record.createdAt),
      }),
    );
  }

  async listDue(now: number, max: number): Promise<OutboxRecord[]> {
    const rows = await this.db
      .select()
      .from(outboxEvent)
      .where(and(eq(outboxEvent.status, "PENDING"), lte(outboxEvent.availableAt, new Date(now))))
      .orderBy(asc(outboxEvent.availableAt))
      .limit(max);
    return rows.map(toRecord);
  }

  async claim(id: string): Promise<number | null> {
    const rows = await this.db
      .update(outboxEvent)
      .set({ status: "PROCESSING", attempts: sql`${outboxEvent.attempts} + 1` })
      .where(and(eq(outboxEvent.id, id), eq(outboxEvent.status, "PENDING")))
      .returning({ attempts: outboxEvent.attempts });
    return rows[0]?.attempts ?? null;
  }

  async markDone(id: string, now: number): Promise<void> {
    await this.db
      .update(outboxEvent)
      .set({ status: "DONE", processedAt: new Date(now) })
      .where(eq(outboxEvent.id, id));
  }

  async retryAt(id: string, availableAt: number, error: string): Promise<void> {
    await this.db
      .update(outboxEvent)
      .set({ status: "PENDING", availableAt: new Date(availableAt), lastError: error })
      .where(eq(outboxEvent.id, id));
  }

  async markFailed(id: string, error: string, now: number): Promise<void> {
    await this.db
      .update(outboxEvent)
      .set({ status: "FAILED", lastError: error, processedAt: new Date(now) })
      .where(eq(outboxEvent.id, id));
  }
}
