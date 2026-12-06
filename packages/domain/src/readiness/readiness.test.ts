import { describe, expect, it } from "vitest";
import { type Priority, type TaskCategory, TaskCategorySchema } from "../tasks/types.js";
import { CATEGORY_WEIGHT, computeReadiness, type ReadinessTask, stageFor } from "./readiness.js";

const t = (
  category: TaskCategory,
  priority: Priority,
  status: ReadinessTask["status"],
): ReadinessTask => ({ category, priority, status });

describe("computeReadiness", () => {
  it("AC1: a critical open and a high done housing task make 43 percent, Survive", () => {
    const result = computeReadiness([
      t("HOUSING", "CRITICAL", "OPEN"),
      t("HOUSING", "HIGH", "DONE"),
    ]);
    expect(result.categories.find((c) => c.category === "HOUSING")).toEqual({
      category: "HOUSING",
      percent: 43,
      done: 1,
      total: 2,
    });
    expect(result.score).toBe(43);
    expect(result.stage).toBe("SURVIVE");
  });

  it("AC2: housing 100 and food 0 make 67, Settle", () => {
    const result = computeReadiness([t("HOUSING", "HIGH", "DONE"), t("FOOD", "HIGH", "OPEN")]);
    expect(result.score).toBe(67);
    expect(result.stage).toBe("SETTLE");
  });

  it("AC3: no tasks gives 0 and a null percent for every category, in schema order", () => {
    const result = computeReadiness([]);
    expect(result.score).toBe(0);
    expect(result.categories.map((c) => c.category)).toEqual(TaskCategorySchema.options);
    expect(result.categories.every((c) => c.percent === null && c.total === 0)).toBe(true);
  });

  it("AC4: completing an open task never lowers the score (200 seeded rounds)", () => {
    let seed = 20261206;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const categories = TaskCategorySchema.options;
    const priorities: Priority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
    for (let round = 0; round < 200; round += 1) {
      const tasks: ReadinessTask[] = Array.from({ length: 1 + Math.floor(next() * 25) }, () =>
        t(
          categories[Math.floor(next() * categories.length)] ?? "FOOD",
          priorities[Math.floor(next() * 4)] ?? "LOW",
          next() < 0.4 ? "DONE" : next() < 0.1 ? "DISMISSED" : "OPEN",
        ),
      );
      const open = tasks.findIndex((task) => task.status === "OPEN");
      if (open === -1) continue;
      const before = computeReadiness(tasks).score;
      const after = computeReadiness(
        tasks.map((task, index) => (index === open ? { ...task, status: "DONE" as const } : task)),
      ).score;
      expect(after).toBeGreaterThanOrEqual(before);
    }
  });

  it("AC5: dismissed tasks alone equal the empty case", () => {
    expect(
      computeReadiness([t("FOOD", "HIGH", "DISMISSED"), t("MONEY", "LOW", "DISMISSED")]),
    ).toEqual(computeReadiness([]));
  });

  it("AC6: category weights sum to 100", () => {
    expect(Object.values(CATEGORY_WEIGHT).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("all done is 100 and Thrive; a low task done beside an open critical one counts little", () => {
    const all = computeReadiness([t("FOOD", "LOW", "DONE"), t("MONEY", "CRITICAL", "DONE")]);
    expect(all.score).toBe(100);
    expect(all.stage).toBe("THRIVE");
    expect(computeReadiness([t("FOOD", "LOW", "DONE"), t("FOOD", "CRITICAL", "OPEN")]).score).toBe(
      20,
    );
  });

  it("stage boundaries: 49, 50, 74, 75, 89, 90", () => {
    expect([49, 50, 74, 75, 89, 90].map(stageFor)).toEqual([
      "SURVIVE",
      "SETTLE",
      "SETTLE",
      "DISCOVER",
      "DISCOVER",
      "THRIVE",
    ]);
  });
});
