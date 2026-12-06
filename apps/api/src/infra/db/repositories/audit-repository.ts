import { desc, eq } from "drizzle-orm";
import type { AuditEntry, AuditRepository } from "../../../modules/identity/audit-ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import { auditLog } from "../schema/index.js";
import { asDbUnitOfWork } from "../unit-of-work.js";

export class DrizzleAuditRepository implements AuditRepository {
  constructor(private readonly db: Db) {}

  stage(uow: UnitOfWork, e: AuditEntry): void {
    asDbUnitOfWork(uow).add(
      this.db.insert(auditLog).values({
        id: e.id,
        userRef: e.userRef,
        action: e.action,
        meta: e.meta,
        createdAt: new Date(e.createdAt),
      }),
    );
  }

  async listByRef(userRef: string, limit: number): Promise<AuditEntry[]> {
    const rows = await this.db
      .select()
      .from(auditLog)
      .where(eq(auditLog.userRef, userRef))
      .orderBy(desc(auditLog.createdAt))
      .limit(limit);
    return rows.map((r) => ({
      id: r.id,
      userRef: r.userRef,
      action: r.action,
      meta: r.meta,
      createdAt: r.createdAt.getTime(),
    }));
  }
}
