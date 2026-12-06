import { z } from "zod";
import {
  type Priority,
  type TaskCategory,
  TaskCategorySchema,
  type TaskStatus,
} from "../tasks/types.js";

/** How much a finished task counts, by priority. */
export const PRIORITY_WEIGHT: Record<Priority, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

/** How much each part of life counts toward the score. Sums to 100. */
export const CATEGORY_WEIGHT: Record<TaskCategory, number> = {
  TRAVEL: 15,
  HOUSING: 20,
  CONNECTIVITY: 10,
  FOOD: 10,
  TRANSPORT: 10,
  MONEY: 10,
  SAFETY: 10,
  HEALTH: 5,
  DAILY_LIVING: 10,
};

export const LifecycleStageSchema = z.enum(["SURVIVE", "SETTLE", "DISCOVER", "THRIVE"]);
export type LifecycleStage = z.infer<typeof LifecycleStageSchema>;

export interface CategoryReadiness {
  category: TaskCategory;
  /** null when the category has no tasks */
  percent: number | null;
  done: number;
  total: number;
}

export interface Readiness {
  score: number;
  stage: LifecycleStage;
  /** In `TaskCategorySchema` order. */
  categories: CategoryReadiness[];
}

export interface ReadinessTask {
  category: TaskCategory;
  priority: Priority;
  status: TaskStatus;
}

export function stageFor(score: number): LifecycleStage {
  if (score < 50) return "SURVIVE";
  if (score < 75) return "SETTLE";
  if (score < 90) return "DISCOVER";
  return "THRIVE";
}

/**
 * How much of the plan is done, by weight. A planning aid, not a grade: no time component, no
 * streaks, no comparison. Dismissed tasks are ignored; categories with no tasks do not pull the
 * score down. Integer arithmetic until the final rounding.
 */
export function computeReadiness(tasks: readonly ReadinessTask[]): Readiness {
  const categories: CategoryReadiness[] = [];
  let weighted = 0;
  let weights = 0;
  for (const category of TaskCategorySchema.options) {
    let doneWeight = 0;
    let totalWeight = 0;
    let done = 0;
    let total = 0;
    for (const task of tasks) {
      if (task.category !== category || task.status === "DISMISSED") continue;
      total += 1;
      totalWeight += PRIORITY_WEIGHT[task.priority];
      if (task.status === "DONE") {
        done += 1;
        doneWeight += PRIORITY_WEIGHT[task.priority];
      }
    }
    const percent = total === 0 ? null : Math.round((100 * doneWeight) / totalWeight);
    categories.push({ category, percent, done, total });
    if (percent !== null) {
      weighted += CATEGORY_WEIGHT[category] * percent;
      weights += CATEGORY_WEIGHT[category];
    }
  }
  const score = weights === 0 ? 0 : Math.round(weighted / weights);
  return { score, stage: stageFor(score), categories };
}
