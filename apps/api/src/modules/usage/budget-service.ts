import type { Clock } from "@slj/domain";
import { RateLimitedError } from "../../shared/errors.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import {
  type BudgetLevel,
  type BudgetService,
  type ConsumeResult,
  type CounterKey,
  DAILY_LIMITS,
  ECONOMY_AT_MICRO_USD,
  GLOBAL_DAILY_LIMITS,
  type UsageRepository,
} from "./ports.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export function utcDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function nextUtcMidnight(now: number): string {
  return new Date(Math.floor(now / DAY_MS) * DAY_MS + DAY_MS).toISOString();
}

/** Counters live in D1 (Workers have no shared memory); every limit is a row per subject, period and key. */
export class D1BudgetService implements BudgetService {
  constructor(
    private readonly deps: {
      repo: UsageRepository;
      clock: Clock;
      monthlyBudgetUsd: number;
    },
  ) {}

  async consume(subject: string, key: CounterKey | "geo_credits", by = 1): Promise<ConsumeResult> {
    const now = this.deps.clock.now();
    const limit = key === "geo_credits" ? GLOBAL_DAILY_LIMITS.geo_credits : DAILY_LIMITS[key];
    const value = await this.deps.repo.add(subject, utcDay(now), key, by);
    return { allowed: value <= limit, value, limit, resetsAt: nextUtcMidnight(now) };
  }

  async enforce(userId: string, key: CounterKey): Promise<void> {
    const result = await this.consume(userId, key);
    if (!result.allowed) throw new RateLimitedError(String(result.limit), result.resetsAt);
  }

  async aiBudgetLevel(userId: string): Promise<BudgetLevel> {
    const now = this.deps.clock.now();
    const { userDay, globalMonth } = await this.deps.repo.aiCosts(
      userId,
      utcDay(now),
      utcDay(now).slice(0, 7),
    );
    const cap = this.deps.monthlyBudgetUsd * 1_000_000;
    if (userDay >= DAILY_LIMITS.ai_cost_micro_usd || globalMonth >= cap) return "EXHAUSTED";
    if (userDay >= ECONOMY_AT_MICRO_USD || globalMonth >= cap * 0.8) return "ECONOMY";
    return "NORMAL";
  }

  stageAiCost(uow: UnitOfWork, userId: string, microUsd: number): void {
    const day = utcDay(this.deps.clock.now());
    this.deps.repo.stageAdd(uow, userId, day, "ai_cost_micro_usd", microUsd);
    this.deps.repo.stageAdd(uow, "global", day.slice(0, 7), "ai_cost_micro_usd", microUsd);
  }
}
