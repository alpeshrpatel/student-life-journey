import { and, desc, eq, lte, sql } from "drizzle-orm";
import type { PlanRecord, PlanRepository } from "../../../modules/planning/ports.js";
import type { Db } from "../client.js";
import { plan } from "../schema/index.js";
import { asDbUnitOfWork, type UnitOfWork } from "../unit-of-work.js";

type Row = typeof plan.$inferSelect;

export function toPlanRecord(row: Row): PlanRecord {
  return { ...row, createdAt: row.createdAt.getTime() };
}

export class DrizzlePlanRepository implements PlanRepository {
  constructor(private readonly db: Db) {}

  async latest(userId: string): Promise<PlanRecord | null> {
    const rows = await this.db
      .select()
      .from(plan)
      .where(eq(plan.userId, userId))
      .orderBy(desc(plan.version))
      .limit(1);
    const row = rows[0];
    return row === undefined ? null : toPlanRecord(row);
  }

  insert(uow: UnitOfWork, record: PlanRecord): void {
    asDbUnitOfWork(uow).add(
      this.db.insert(plan).values({ ...record, createdAt: new Date(record.createdAt) }),
    );
  }

  pruneOld(uow: UnitOfWork, userId: string, keep: number): void {
    const maxVersion = this.db
      .select({ max: sql<number>`max(${plan.version})` })
      .from(plan)
      .where(eq(plan.userId, userId));
    asDbUnitOfWork(uow).add(
      this.db
        .delete(plan)
        .where(and(eq(plan.userId, userId), lte(plan.version, sql`(${maxVersion}) - ${keep}`))),
    );
  }
}
