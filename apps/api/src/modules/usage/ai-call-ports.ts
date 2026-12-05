import type { AiCallRecord } from "@slj/ai";
import type { UnitOfWork } from "../../shared/unit-of-work.js";

/** A call record plus the request-level facts the sink adds when it flushes. */
export interface AiCallRow extends AiCallRecord {
  id: string;
  intent: string | null;
  topic: string | null;
  guardrails: string[];
  budgetLevel: "NORMAL" | "ECONOMY" | "EXHAUSTED";
  createdAt: number;
}

export interface AiCallRepository {
  stageInsert(uow: UnitOfWork, rows: AiCallRow[]): void;
  /** Deletes rows created before `before` (epoch ms); returns how many. */
  deleteBefore(before: number): Promise<number>;
}
