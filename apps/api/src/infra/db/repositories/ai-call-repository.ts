import { lt } from "drizzle-orm";
import type { AiCallRepository, AiCallRow } from "../../../modules/usage/ai-call-ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import { aiCall } from "../schema/index.js";
import { asDbUnitOfWork } from "../unit-of-work.js";

export class DrizzleAiCallRepository implements AiCallRepository {
  constructor(private readonly db: Db) {}

  stageInsert(uow: UnitOfWork, rows: AiCallRow[]): void {
    const dbUow = asDbUnitOfWork(uow);
    for (const r of rows) {
      dbUow.add(
        this.db.insert(aiCall).values({
          id: r.id,
          userId: r.userId,
          task: r.task,
          intent: r.intent,
          topic: r.topic,
          tier: r.tier,
          providerId: r.providerId,
          promptId: r.promptId,
          promptVersion: r.promptVersion,
          inputTokens: r.inputTokens,
          outputTokens: r.outputTokens,
          costMicroUsd: r.costMicroUsd,
          latencyMs: r.latencyMs,
          outcome: r.outcome,
          fallbackReason: r.fallbackReason,
          guardrails: r.guardrails,
          budgetLevel: r.budgetLevel,
          createdAt: new Date(r.createdAt),
        }),
      );
    }
  }

  async deleteBefore(before: number): Promise<number> {
    const rows = await this.db
      .delete(aiCall)
      .where(lt(aiCall.createdAt, new Date(before)))
      .returning({ id: aiCall.id });
    return rows.length;
  }
}
