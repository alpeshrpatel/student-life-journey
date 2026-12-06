import type { UnitOfWork } from "../../shared/unit-of-work.js";

/** Per-user daily limits (03 §13). */
export const DAILY_LIMITS = {
  concierge_msgs: 40,
  plan_regens: 6,
  extractions: 20,
  geo_calls: 60,
  places_upstream: 30,
  client_events: 200,
  task_creates: 100,
  exports: 3,
  feedback: 10,
  ai_cost_micro_usd: 30_000,
} as const;
export type CounterKey = keyof typeof DAILY_LIMITS;
export const GLOBAL_DAILY_LIMITS = { geo_credits: 2_800 } as const;
/** 70% of the daily AI cost cap. */
export const ECONOMY_AT_MICRO_USD = 21_000;
export type BudgetLevel = "NORMAL" | "ECONOMY" | "EXHAUSTED";

export interface ConsumeResult {
  allowed: boolean;
  value: number;
  limit: number;
  /** Next 00:00 UTC, ISO. */
  resetsAt: string;
}

export interface BudgetService {
  /** Atomically adds `by` (default 1) and reports whether the new value is within the limit. One database call. */
  consume(subject: string, key: CounterKey | "geo_credits", by?: number): Promise<ConsumeResult>;
  /** consume(); throws RateLimitedError({ limit, resetsAt }) when not allowed. */
  enforce(userId: string, key: CounterKey): Promise<void>;
  /** Reads the user's daily AI cost and the global monthly AI cost (one batch). */
  aiBudgetLevel(userId: string): Promise<BudgetLevel>;
  /** Adds the cost to the user's daily counter and the global monthly counter in the given unit of work. */
  stageAiCost(uow: UnitOfWork, userId: string, microUsd: number): void;
}

export interface UsageRepository {
  /** Adds `by` to the counter and returns the new value (one statement, `RETURNING`). */
  add(subject: string, period: string, key: string, by: number): Promise<number>;
  stageAdd(uow: UnitOfWork, subject: string, period: string, key: string, by: number): void;
  /** Values of the two AI cost counters, in one batch. */
  aiCosts(
    userId: string,
    day: string,
    month: string,
  ): Promise<{ userDay: number; globalMonth: number }>;
  /** Deletes daily counters whose period is before `day` (YYYY-MM-DD); monthly rows are kept. */
  deleteDailyBefore(day: string): Promise<number>;
}
