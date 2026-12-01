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

export const SafetySpec: PrioritySpec = {
  name: "SafetySpec",
  points: (task) => (task.category === "SAFETY" || task.category === "HEALTH" ? 8 : 0),
};

/** Closer arrival means more points (fixes prototype defect D-08). */
export const ArrivalDependencySpec: PrioritySpec = {
  name: "ArrivalDependencySpec",
  points: (task, ctx) => {
    if (task.phase !== "BEFORE_ARRIVAL" || ctx.daysUntilArrival < 0) return 0;
    return Math.min(14, Math.max(0, 14 - ctx.daysUntilArrival));
  },
};

export const DeadlineSpec: PrioritySpec = {
  name: "DeadlineSpec",
  points: (task, ctx) => {
    if (task.dueDate === null) return 0;
    const days = daysBetween(ctx.today, task.dueDate);
    if (days <= 0) return 20;
    if (days <= 2) return 15;
    if (days <= 7) return 8;
    return 0;
  },
};

export const FinancialImpactSpec: PrioritySpec = {
  name: "FinancialImpactSpec",
  points: (task) => (task.category === "MONEY" || task.category === "HOUSING" ? 6 : 0),
};

export const HousingBlockerSpec: PrioritySpec = {
  name: "HousingBlockerSpec",
  points: (task, ctx) =>
    ctx.housingStatus === "SEARCHING" && task.category === "HOUSING" ? 25 : 0,
};

export const PhaseRelevanceSpec: PrioritySpec = {
  name: "PhaseRelevanceSpec",
  points: (task, ctx) => journeyPhaseFor(ctx.daysUntilArrival).relevance(task.phase),
};

export const DEFAULT_SPECS: readonly PrioritySpec[] = [
  SafetySpec,
  ArrivalDependencySpec,
  DeadlineSpec,
  FinancialImpactSpec,
  HousingBlockerSpec,
  PhaseRelevanceSpec,
];
