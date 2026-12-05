import { and, desc, eq, lte, notInArray, sql } from "drizzle-orm";
import type {
  PastPlanRecord,
  PlanRecord,
  PlanRepository,
} from "../../../modules/planning/ports.js";
import type { Db } from "../client.js";
import { pastPlan, plan } from "../schema/index.js";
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

  archive(uow: UnitOfWork, record: PastPlanRecord, keep: number): void {
    const { tasks, archivedAt, ...rest } = record;
    const batch = asDbUnitOfWork(uow);
    batch.add(
      this.db.insert(pastPlan).values({
        ...rest,
        tasksJson: JSON.stringify(tasks),
        archivedAt: new Date(archivedAt),
      }),
    );
    const newest = this.db
      .select({ id: pastPlan.id })
      .from(pastPlan)
      .where(eq(pastPlan.userId, record.userId))
      .orderBy(desc(pastPlan.archivedAt), desc(pastPlan.id))
      .limit(keep);
    batch.add(
      this.db
        .delete(pastPlan)
        .where(and(eq(pastPlan.userId, record.userId), notInArray(pastPlan.id, newest))),
    );
  }

  async listPast(userId: string): Promise<PastPlanRecord[]> {
    const rows = await this.db
      .select()
      .from(pastPlan)
      .where(eq(pastPlan.userId, userId))
      .orderBy(desc(pastPlan.archivedAt), desc(pastPlan.id));
    return rows.map(({ tasksJson, archivedAt, ...rest }) => ({
      ...rest,
      tasks: JSON.parse(tasksJson) as PastPlanRecord["tasks"],
      archivedAt: archivedAt.getTime(),
    }));
  }
}
