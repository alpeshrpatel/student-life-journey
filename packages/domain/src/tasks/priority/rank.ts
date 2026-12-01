import { PRIORITY_ORDER } from "../types.js";
import {
  BASE_POINTS,
  DEFAULT_SPECS,
  type PrioritySpec,
  type RankableTask,
  type RankContext,
} from "./specifications.js";

export interface ScoredTask<T> {
  task: T;
  score: number;
  breakdown: { name: string; points: number }[];
}

/** Base points for the priority plus every spec's points. */
export function scoreTask<T extends RankableTask>(
  task: T,
  ctx: RankContext,
  specs: readonly PrioritySpec[] = DEFAULT_SPECS,
): ScoredTask<T> {
  const breakdown = specs.map((s) => ({ name: s.name, points: s.points(task, ctx) }));
  const score = breakdown.reduce((sum, item) => sum + item.points, BASE_POINTS[task.priority]);
  return { task, score, breakdown };
}

/** Score descending, then priority, then sortOrder; pass OPEN tasks only. */
export function rankTasks<T extends RankableTask>(
  tasks: readonly T[],
  ctx: RankContext,
  limit?: number,
): ScoredTask<T>[] {
  const ranked = tasks
    .map((task) => scoreTask(task, ctx))
    .sort(
      (a, b) =>
        b.score - a.score ||
        PRIORITY_ORDER[a.task.priority] - PRIORITY_ORDER[b.task.priority] ||
        a.task.sortOrder - b.task.sortOrder,
    );
  return limit === undefined ? ranked : ranked.slice(0, limit);
}
