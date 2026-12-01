import { describe, expect, it } from "vitest";
import { rankTasks, scoreTask } from "./rank.js";
import type { RankContext, RankableTask } from "./specifications.js";

type T = RankableTask & { id: string };
const t = (id: string, over: Partial<T> = {}): T => ({
  id,
  priority: "MEDIUM",
  phase: "FIRST_7_DAYS",
  category: "DAILY_LIVING",
  dueDate: null,
  sortOrder: 0,
  ...over,
});
const ctx = (over: Partial<RankContext> = {}): RankContext => ({
  daysUntilArrival: 12,
  housingStatus: "SEARCHING",
  today: "2026-12-01",
  ...over,
});

describe("rankTasks", () => {
  it("ranks 'Find housing' first and shows the HousingBlockerSpec points", () => {
    const housing = t("housing", {
      priority: "CRITICAL",
      category: "HOUSING",
      phase: "BEFORE_ARRIVAL",
    });
    const bedding = t("bedding", {
      priority: "LOW",
      category: "DAILY_LIVING",
      phase: "FIRST_7_DAYS",
    });
    const ranked = rankTasks([bedding, housing], ctx());
    expect(ranked[0]?.task.id).toBe("housing");
    expect(ranked[0]?.breakdown).toContainEqual({ name: "HousingBlockerSpec", points: 25 });
  });

  it("returns [] for an empty list", () => {
    expect(rankTasks([], ctx())).toEqual([]);
  });

  it("breaks ties by priority, then sortOrder", () => {
    // First week, housing secured: HIGH/ONGOING = 30 + 4 and MEDIUM/FIRST_24_HOURS = 20 + 14.
    const c = ctx({ housingStatus: "SECURED", daysUntilArrival: -3 });
    const high = t("high", { priority: "HIGH", phase: "ONGOING" });
    const medium = t("medium", { priority: "MEDIUM", phase: "FIRST_24_HOURS" });
    expect(scoreTask(high, c).score).toBe(scoreTask(medium, c).score);
    expect(rankTasks([medium, high], c).map((r) => r.task.id)).toEqual(["high", "medium"]);

    const a = t("a", { sortOrder: 2 });
    const b = t("b", { sortOrder: 1 });
    expect(rankTasks([a, b], c).map((r) => r.task.id)).toEqual(["b", "a"]);
  });

  it("limit caps the result", () => {
    const tasks = [t("1"), t("2", { sortOrder: 1 }), t("3", { sortOrder: 2 })];
    expect(rankTasks(tasks, ctx(), 2)).toHaveLength(2);
  });

  it("a BEFORE_ARRIVAL task never scores lower at 3 days than at 20 (AC4)", () => {
    const task = t("x", { phase: "BEFORE_ARRIVAL" });
    // Days 1-30 only: at day 0 PhaseRelevanceSpec drops 18 -> 12 (story table), see log.
    for (let near = 1; near <= 30; near++) {
      for (let far = near; far <= 30; far++) {
        const closer = scoreTask(task, ctx({ daysUntilArrival: near })).score;
        const farther = scoreTask(task, ctx({ daysUntilArrival: far })).score;
        expect(closer).toBeGreaterThanOrEqual(farther);
      }
    }
    expect(scoreTask(task, ctx({ daysUntilArrival: 3 })).score).toBeGreaterThanOrEqual(
      scoreTask(task, ctx({ daysUntilArrival: 20 })).score,
    );
  });
});
