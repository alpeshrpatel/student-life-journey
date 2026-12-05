import type { BudgetLevel, BudgetPort } from "@slj/ai";
import type { BudgetService } from "../../modules/usage/ports.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";

/**
 * One instance per request. The level is loaded once by the service (`BudgetService.aiBudgetLevel`)
 * and passed in, so a model call never touches the database.
 */
export class RequestBudgetPort implements BudgetPort {
  private total = 0;

  constructor(
    private readonly currentLevel: BudgetLevel,
    private readonly userId: string | undefined,
  ) {}

  level(): BudgetLevel {
    return this.currentLevel;
  }

  addCost(_userId: string | undefined, microUsd: number): void {
    this.total += microUsd;
  }

  get totalMicroUsd(): number {
    return this.total;
  }

  /** Adds the accumulated cost to the user's daily and the global monthly counters. No-op at 0. */
  flush(uow: UnitOfWork, budget: BudgetService): void {
    if (this.total <= 0 || this.userId === undefined) return;
    budget.stageAiCost(uow, this.userId, this.total);
    this.total = 0;
  }
}
