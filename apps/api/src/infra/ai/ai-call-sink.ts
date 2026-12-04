import type { AiCallRecord, AiCallSink, BudgetLevel } from "@slj/ai";
import type { IdGenerator } from "@slj/domain";
import type { AiCallRepository } from "../../modules/usage/ai-call-ports.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";

export interface CallAnnotations {
  intent?: string | null;
  topic?: string | null;
  guardrails?: string[];
  budgetLevel: BudgetLevel;
}

/** Buffers one request's call records in memory; nothing is written during a model call. */
export class BufferedAiCallSink implements AiCallSink {
  private records: AiCallRecord[] = [];

  record(entry: AiCallRecord): void {
    this.records.push(entry);
  }

  get entries(): readonly AiCallRecord[] {
    return this.records;
  }

  /** Marks the last successful record as blocked or fallback after the guardrails have run. */
  amendLast(patch: Pick<AiCallRecord, "outcome" | "fallbackReason">): void {
    for (let i = this.records.length - 1; i >= 0; i--) {
      const r = this.records[i];
      if (r?.outcome === "ok") {
        this.records[i] = { ...r, ...patch };
        return;
      }
    }
  }

  /** Stages one `ai_call` row per record with the request-level annotations. No-op when empty. */
  flush(
    uow: UnitOfWork,
    repo: AiCallRepository,
    ids: IdGenerator,
    now: number,
    annotations: CallAnnotations,
  ): void {
    if (this.records.length === 0) return;
    repo.stageInsert(
      uow,
      this.records.map((r) => ({
        ...r,
        id: ids.next(),
        intent: annotations.intent ?? null,
        topic: annotations.topic ?? null,
        guardrails: annotations.guardrails ?? [],
        budgetLevel: annotations.budgetLevel,
        createdAt: now,
      })),
    );
    this.records = [];
  }
}
