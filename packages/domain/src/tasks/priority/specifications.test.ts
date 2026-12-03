import { describe, expect, it } from "vitest";
import {
  ArrivalDependencySpec,
  DEFAULT_SPECS,
  DeadlineSpec,
  FinancialImpactSpec,
  HousingBlockerSpec,
  PhaseRelevanceSpec,
  SafetySpec,
  type RankContext,
  type RankableTask,
} from "./specifications.js";

const task = (overrides: Partial<RankableTask> = {}): RankableTask => ({
  priority: "MEDIUM",
  phase: "BEFORE_ARRIVAL",
  category: "DAILY_LIVING",
  dueDate: null,
  sortOrder: 0,
  ...overrides,
});
const ctx = (overrides: Partial<RankContext> = {}): RankContext => ({
  daysUntilArrival: 10,
  housingStatus: "SECURED",
  today: "2026-11-10",
  ...overrides,
});

describe("priority specifications", () => {
  it("SafetySpec", () => {
    expect(SafetySpec.points(task({ category: "SAFETY" }), ctx())).toBe(8);
    expect(SafetySpec.points(task({ category: "HEALTH" }), ctx())).toBe(8);
    expect(SafetySpec.points(task({ category: "FOOD" }), ctx())).toBe(0);
  });

  it("AC1: ArrivalDependencySpec", () => {
    expect(ArrivalDependencySpec.points(task(), ctx({ daysUntilArrival: 2 }))).toBe(12);
    expect(ArrivalDependencySpec.points(task(), ctx({ daysUntilArrival: 30 }))).toBe(0);
    expect(ArrivalDependencySpec.points(task(), ctx({ daysUntilArrival: 0 }))).toBe(14);
    expect(ArrivalDependencySpec.points(task(), ctx({ daysUntilArrival: -1 }))).toBe(0);
    expect(
      ArrivalDependencySpec.points(task({ phase: "FIRST_7_DAYS" }), ctx({ daysUntilArrival: 2 })),
    ).toBe(0);
  });

  it("AC3: DeadlineSpec", () => {
    const at = (dueDate: string | null) => DeadlineSpec.points(task({ dueDate }), ctx());
    expect(at(null)).toBe(0);
    expect(at("2026-11-09")).toBe(20);
    expect(at("2026-11-10")).toBe(20);
    expect(at("2026-11-12")).toBe(15);
    expect(at("2026-11-13")).toBe(8);
    expect(at("2026-11-17")).toBe(8);
    expect(at("2026-11-18")).toBe(0);
  });

  it("FinancialImpactSpec", () => {
    expect(FinancialImpactSpec.points(task({ category: "MONEY" }), ctx())).toBe(6);
    expect(FinancialImpactSpec.points(task({ category: "HOUSING" }), ctx())).toBe(6);
    expect(FinancialImpactSpec.points(task({ category: "TRAVEL" }), ctx())).toBe(0);
  });

  it("HousingBlockerSpec", () => {
    const housing = task({ category: "HOUSING" });
    expect(HousingBlockerSpec.points(housing, ctx({ housingStatus: "SEARCHING" }))).toBe(25);
    expect(HousingBlockerSpec.points(housing, ctx({ housingStatus: "SECURED" }))).toBe(0);
    expect(HousingBlockerSpec.points(task(), ctx({ housingStatus: "SEARCHING" }))).toBe(0);
  });

  it("HousingBlockerSpec is phase-aware around the arrival date", () => {
    const searching = (daysUntilArrival: number) =>
      ctx({ housingStatus: "SEARCHING", daysUntilArrival });
    const pre = task({ category: "HOUSING", phase: "BEFORE_ARRIVAL" });
    const afterPhases = ["FIRST_24_HOURS", "FIRST_7_DAYS", "ONGOING"] as const;

    // Before arrival: only pre-arrival housing tasks get the bonus.
    expect(HousingBlockerSpec.points(pre, searching(5))).toBe(25);
    for (const phase of afterPhases) {
      expect(HousingBlockerSpec.points(task({ category: "HOUSING", phase }), searching(5))).toBe(0);
    }

    // Day 0 and after: post-arrival tasks get it, leftover pre-arrival tasks do not.
    for (const days of [0, -3]) {
      expect(HousingBlockerSpec.points(pre, searching(days))).toBe(0);
      for (const phase of afterPhases) {
        expect(
          HousingBlockerSpec.points(task({ category: "HOUSING", phase }), searching(days)),
        ).toBe(25);
      }
    }
  });

  it("PhaseRelevanceSpec", () => {
    expect(PhaseRelevanceSpec.points(task(), ctx({ daysUntilArrival: 5 }))).toBe(18);
    expect(
      PhaseRelevanceSpec.points(task({ phase: "ONGOING" }), ctx({ daysUntilArrival: 5 })),
    ).toBe(0);
  });

  it("DEFAULT_SPECS keeps the documented order", () => {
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
