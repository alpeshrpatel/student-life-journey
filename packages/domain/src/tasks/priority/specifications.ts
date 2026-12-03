import { journeyPhaseFor } from "../../journey/phase.js";
import type { HousingStatus } from "../../relocation/types.js";
import { daysBetween } from "../../time/dates.js";
import type { PlanPhase, Priority, TaskCategory } from "../types.js";

export interface RankContext {
  daysUntilArrival: number;
  housingStatus: HousingStatus;
  /** YYYY-MM-DD in the destination zone. */
  today: string;
}

export interface RankableTask {
  priority: Priority;
  phase: PlanPhase;
  category: TaskCategory;
  dueDate: string | null;
  sortOrder: number;
}

/** Specification: one rule that returns points for one task in one context. */
export interface PrioritySpec {
  readonly name: string;
  points(task: RankableTask, ctx: RankContext): number;
}

export const BASE_POINTS: Record<Priority, number> = {
  CRITICAL: 40,
  HIGH: 30,
  MEDIUM: 20,
  LOW: 10,
};

const spec = (name: string, points: PrioritySpec["points"]): PrioritySpec =>
  Object.freeze({ name, points });

export const SafetySpec = spec("SafetySpec", (task) =>
  task.category === "SAFETY" || task.category === "HEALTH" ? 8 : 0,
);

/** Closer arrival means more points for pre-arrival work (fixes D-08). */
export const ArrivalDependencySpec = spec("ArrivalDependencySpec", (task, ctx) => {
  if (task.phase !== "BEFORE_ARRIVAL" || ctx.daysUntilArrival < 0) return 0;
  return Math.min(14, Math.max(0, 14 - ctx.daysUntilArrival));
});

export const DeadlineSpec = spec("DeadlineSpec", (task, ctx) => {
  if (task.dueDate === null) return 0;
  const days = daysBetween(ctx.today, task.dueDate);
  if (days <= 0) return 20;
  if (days <= 2) return 15;
  if (days <= 7) return 8;
  return 0;
});

export const FinancialImpactSpec = spec("FinancialImpactSpec", (task) =>
  task.category === "MONEY" || task.category === "HOUSING" ? 6 : 0,
);

/**
 * Phase-aware: while housing is SEARCHING, the +25 goes to the housing tasks
 * that matter in the traveller's current phase. Before arrival (days > 0) that
 * is BEFORE_ARRIVAL; on or after arrival (days <= 0) it is every post-arrival
 * phase. Leftover pre-arrival housing tasks then rank through DeadlineSpec only.
 */
export const HousingBlockerSpec = spec("HousingBlockerSpec", (task, ctx) => {
  if (ctx.housingStatus !== "SEARCHING" || task.category !== "HOUSING") return 0;
  const preArrival = task.phase === "BEFORE_ARRIVAL";
  return ctx.daysUntilArrival > 0 === preArrival ? 25 : 0;
});

export const PhaseRelevanceSpec = spec("PhaseRelevanceSpec", (task, ctx) =>
  journeyPhaseFor(ctx.daysUntilArrival).relevance(task.phase),
);

export const DEFAULT_SPECS: readonly PrioritySpec[] = Object.freeze([
  SafetySpec,
  ArrivalDependencySpec,
  DeadlineSpec,
  FinancialImpactSpec,
  HousingBlockerSpec,
  PhaseRelevanceSpec,
]);
