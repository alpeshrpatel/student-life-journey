import type { UnitOfWork } from "../../shared/unit-of-work.js";

export interface NewOutboxRecord {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  userId: string | null;
  /** Epoch milliseconds. */
  availableAt: number;
  createdAt: number;
}

export interface OutboxRecord extends NewOutboxRecord {
  status: "PENDING" | "PROCESSING" | "DONE" | "FAILED";
  attempts: number;
}

export interface OutboxRepository {
  /** Adds the insert (PENDING, attempts 0) to the caller's unit of work. */
  add(uow: UnitOfWork, record: NewOutboxRecord): void;
  /** PENDING events with availableAt <= now, oldest first (1 call). */
  listDue(now: number, max: number): Promise<OutboxRecord[]>;
  /** PENDING → PROCESSING (claim time recorded in `processed_at`) and attempts + 1. Returns the new attempt count, or null when another invocation took it. */
  claim(id: string, now: number): Promise<number | null>;
  markDone(id: string, now: number): Promise<void>;
  /** Back to PENDING, due again at `availableAt`. */
  retryAt(id: string, availableAt: number, error: string): Promise<void>;
  markFailed(id: string, error: string, now: number): Promise<void>;
  /** PROCESSING rows claimed before `before` go back to PENDING (a crashed invocation). Returns the count (1 call). */
  releaseStuck(before: number): Promise<number>;
  /** Deletes DONE rows processed before `before`. Returns the count (1 call). */
  deleteDoneBefore(before: number): Promise<number>;
}
