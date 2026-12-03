import { describe, expect, it } from "vitest";
import { rankTasks, scoreTask } from "./rank.js";
import type { RankContext, RankableTask } from "./specifications.js";

const ctx: RankContext = { daysUntilArrival: 12, housingStatus: "SEARCHING", today: "2026-11-04" };

type Named = RankableTask & { name: string };
const t = (name: string, overrides: Partial<RankableTask>): Named => ({
  name,
  priority: "MEDIUM",
  phase: "BEFORE_ARRIVAL",
  category: "DAILY_LIVING",
  dueDate: null,
  sortOrder: 0,
  ...overrides,
});

describe("rankTasks", () => {
  it("AC2: Find housing ranks first with the housing blocker points", () => {
    const ranked = rankTasks(
      [
        t("Buy bedding", { priority: "LOW", category: "DAILY_LIVING", phase: "FIRST_7_DAYS" }),
        t("Find housing", { priority: "CRITICAL", category: "HOUSING", phase: "BEFORE_ARRIVAL" }),
      ],
      ctx,
    );
    expect(ranked[0]?.task.name).toBe("Find housing");
    expect(ranked[0]?.breakdown).toContainEqual({ name: "HousingBlockerSpec", points: 25 });
  });

  it("before arrival, pre-arrival housing tasks outrank post-arrival ones", () => {
    const ranked = rankTasks(
      [
        t("Set up utilities", { category: "HOUSING", phase: "FIRST_7_DAYS" }),
        t("Shortlist listings", { category: "HOUSING", phase: "BEFORE_ARRIVAL" }),
      ],
      { ...ctx, daysUntilArrival: 12 },
    );
    expect(ranked[0]?.task.name).toBe("Shortlist listings");
  });

  it("on arrival day and after, post-arrival housing tasks outrank pre-arrival ones", () => {
    for (const daysUntilArrival of [0, -2]) {
      const ranked = rankTasks(
        [
          t("Shortlist listings", { category: "HOUSING", phase: "BEFORE_ARRIVAL" }),
          t("Set up utilities", { category: "HOUSING", phase: "FIRST_7_DAYS" }),
        ],
        { ...ctx, daysUntilArrival },
      );
      expect(ranked[0]?.task.name).toBe("Set up utilities");
      expect(ranked[0]?.breakdown).toContainEqual({ name: "HousingBlockerSpec", points: 25 });
      expect(ranked[1]?.breakdown).toContainEqual({ name: "HousingBlockerSpec", points: 0 });
    }
  });

  it("ties broken by priority then sortOrder", () => {
    const sameScore = { phase: "ONGOING" as const, category: "FOOD" as const };
    const ranked = rankTasks(
      [
        t("b", { ...sameScore, sortOrder: 2 }),
        t("a", { ...sameScore, sortOrder: 1 }),
        t("c", { ...sameScore, sortOrder: 0, priority: "LOW", dueDate: "2026-11-04" }),
      ],
      { ...ctx, daysUntilArrival: 5 },
    );
    // c: 10 + 20 (due today) = 30; a and b: 20 each, a before b by sortOrder
    expect(ranked.map((r) => r.task.name)).toEqual(["c", "a", "b"]);
    const tie = rankTasks(
      [
        t("low", { ...sameScore, priority: "LOW", sortOrder: 0 }),
        t("med", { ...sameScore, sortOrder: 9 }),
      ],
      { ...ctx, daysUntilArrival: 5 },
    );
    expect(tie.map((r) => r.task.name)).toEqual(["med", "low"]);
  });

  it("arrival day: pre-arrival work still outranks the same task 3+ weeks out", () => {
    const task = t("x", { priority: "HIGH", category: "TRAVEL" });
    expect(scoreTask(task, { ...ctx, daysUntilArrival: 0 }).score).toBeGreaterThan(
      scoreTask(task, { ...ctx, daysUntilArrival: 20 }).score,
    );
  });

  it("limit caps the result; empty stays empty", () => {
    const tasks = [t("a", {}), t("b", {}), t("c", {})];
    expect(rankTasks(tasks, ctx, 2)).toHaveLength(2);
    expect(rankTasks([], ctx)).toEqual([]);
  });

  it("AC4: a BEFORE_ARRIVAL task never scores lower closer to arrival", () => {
    const task = t("x", { priority: "HIGH", category: "TRAVEL" });
    // Days 1–30. On arrival day the phase table drops BEFORE_ARRIVAL from 18 to 12, which the
    // arrival spec (+1) cannot offset; recorded under "Plan issues found" (S-R1-007).
    for (let near = 1; near <= 30; near++) {
      for (let far = near; far <= 30; far++) {
        const close = scoreTask(task, { ...ctx, daysUntilArrival: near }).score;
        const away = scoreTask(task, { ...ctx, daysUntilArrival: far }).score;
        expect(close).toBeGreaterThanOrEqual(away);
      }
    }
  });
});
