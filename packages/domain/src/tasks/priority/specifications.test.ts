import { describe, expect, it } from "vitest";
import {
  ArrivalDependencySpec,
  BASE_POINTS,
  DEFAULT_SPECS,
  DeadlineSpec,
  FinancialImpactSpec,
  HousingBlockerSpec,
  PhaseRelevanceSpec,
  SafetySpec,
} from "./specifications.js";
import type { RankContext, RankableTask } from "./specifications.js";

const task = (over: Partial<RankableTask> = {}): RankableTask => ({
  priority: "MEDIUM",
  phase: "FIRST_7_DAYS",
  category: "DAILY_LIVING",
  dueDate: null,
  sortOrder: 0,
  ...over,
});
const ctx = (over: Partial<RankContext> = {}): RankContext => ({
  daysUntilArrival: 10,
  housingStatus: "SECURED",
  today: "2026-12-01",
  ...over,
});

describe("BASE_POINTS", () => {
  it("is 40/30/20/10", () => {
    expect(BASE_POINTS).toEqual({ CRITICAL: 40, HIGH: 30, MEDIUM: 20, LOW: 10 });
  });
});

describe("DEFAULT_SPECS", () => {
  it("lists the six specs in order", () => {
    expect(DEFAULT_SPECS.map((s) => s.name)).toEqual([
      "SafetySpec",
      "ArrivalDependencySpec",
      "DeadlineSpec",
      "FinancialImpactSpec",
      "HousingBlockerSpec",
      "PhaseRelevanceSpec",
    ]);
  });
});

describe("SafetySpec", () => {
  it.each(["SAFETY", "HEALTH"] as const)("fires for %s", (category) => {
    expect(SafetySpec.points(task({ category }), ctx())).toBe(8);
  });
  it("does not fire for other categories", () => {
    expect(SafetySpec.points(task({ category: "FOOD" }), ctx())).toBe(0);
  });
});

describe("ArrivalDependencySpec", () => {
  const before = task({ phase: "BEFORE_ARRIVAL" });
  it("gives 12 at 2 days and 0 at 30 days", () => {
    expect(ArrivalDependencySpec.points(before, ctx({ daysUntilArrival: 2 }))).toBe(12);
    expect(ArrivalDependencySpec.points(before, ctx({ daysUntilArrival: 30 }))).toBe(0);
  });
  it("gives 14 on the arrival day", () => {
    expect(ArrivalDependencySpec.points(before, ctx({ daysUntilArrival: 0 }))).toBe(14);
  });
  it("gives 0 after arrival", () => {
    expect(ArrivalDependencySpec.points(before, ctx({ daysUntilArrival: -1 }))).toBe(0);
  });
  it("gives 0 for tasks outside BEFORE_ARRIVAL", () => {
    expect(
      ArrivalDependencySpec.points(task({ phase: "ONGOING" }), ctx({ daysUntilArrival: 2 })),
    ).toBe(0);
  });
});

describe("DeadlineSpec", () => {
  it.each<[string | null, number]>([
    [null, 0],
    ["2026-11-30", 20],
    ["2026-12-01", 20],
    ["2026-12-02", 15],
    ["2026-12-03", 15],
    ["2026-12-04", 8],
    ["2026-12-08", 8],
    ["2026-12-09", 0],
  ])("due %s -> %i", (dueDate, expected) => {
    expect(DeadlineSpec.points(task({ dueDate }), ctx())).toBe(expected);
  });
});

describe("FinancialImpactSpec", () => {
  it.each(["MONEY", "HOUSING"] as const)("fires for %s", (category) => {
    expect(FinancialImpactSpec.points(task({ category }), ctx())).toBe(6);
  });
  it("does not fire otherwise", () => {
    expect(FinancialImpactSpec.points(task({ category: "TRAVEL" }), ctx())).toBe(0);
  });
});

describe("HousingBlockerSpec", () => {
  it("fires only for SEARCHING and HOUSING", () => {
    const housing = task({ category: "HOUSING" });
    expect(HousingBlockerSpec.points(housing, ctx({ housingStatus: "SEARCHING" }))).toBe(25);
    expect(HousingBlockerSpec.points(housing, ctx({ housingStatus: "SECURED" }))).toBe(0);
    expect(
      HousingBlockerSpec.points(task({ category: "MONEY" }), ctx({ housingStatus: "SEARCHING" })),
    ).toBe(0);
  });
});

describe("PhaseRelevanceSpec", () => {
  it("delegates to the journey phase state", () => {
    expect(
      PhaseRelevanceSpec.points(task({ phase: "BEFORE_ARRIVAL" }), ctx({ daysUntilArrival: 5 })),
    ).toBe(18);
    expect(
      PhaseRelevanceSpec.points(task({ phase: "ONGOING" }), ctx({ daysUntilArrival: -30 })),
    ).toBe(12);
  });
});
