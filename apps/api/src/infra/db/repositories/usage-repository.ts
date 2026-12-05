import { and, eq, like, lt, sql } from "drizzle-orm";
import type { UsageRepository } from "../../../modules/usage/ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import { usageCounter } from "../schema/index.js";
import { asDbUnitOfWork } from "../unit-of-work.js";

export class DrizzleUsageRepository implements UsageRepository {
  constructor(private readonly db: Db) {}

  private upsert(subject: string, period: string, key: string, by: number) {
    return this.db
      .insert(usageCounter)
      .values({ subject, period, key, value: by })
      .onConflictDoUpdate({
        target: [usageCounter.subject, usageCounter.period, usageCounter.key],
        set: { value: sql`${usageCounter.value} + excluded.value` },
      });
  }

  async add(subject: string, period: string, key: string, by: number): Promise<number> {
    const rows = await this.upsert(subject, period, key, by).returning({
      value: usageCounter.value,
    });
    const row = rows[0];
    if (row === undefined) throw new Error("Counter upsert returned no row");
    return row.value;
  }

  stageAdd(uow: UnitOfWork, subject: string, period: string, key: string, by: number): void {
    asDbUnitOfWork(uow).add(this.upsert(subject, period, key, by));
  }

  async aiCosts(
    userId: string,
    day: string,
    month: string,
  ): Promise<{ userDay: number; globalMonth: number }> {
    const key = "ai_cost_micro_usd";
    const [user, global] = await this.db.batch([
      this.db
        .select({ value: usageCounter.value })
        .from(usageCounter)
        .where(
          and(
            eq(usageCounter.subject, userId),
            eq(usageCounter.period, day),
            eq(usageCounter.key, key),
          ),
        ),
      this.db
        .select({ value: usageCounter.value })
        .from(usageCounter)
        .where(
          and(
            eq(usageCounter.subject, "global"),
            eq(usageCounter.period, month),
            eq(usageCounter.key, key),
          ),
        ),
    ]);
    return { userDay: user[0]?.value ?? 0, globalMonth: global[0]?.value ?? 0 };
  }

  async deleteDailyBefore(day: string): Promise<number> {
    const rows = await this.db
      .delete(usageCounter)
      .where(and(like(usageCounter.period, "____-__-__"), lt(usageCounter.period, day)))
      .returning({ key: usageCounter.key });
    return rows.length;
  }
}
