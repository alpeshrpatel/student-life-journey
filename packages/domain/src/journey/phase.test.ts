import { describe, expect, it } from "vitest";
import type { PlanPhase } from "../tasks/types.js";
import { currentDayIndex, journeyPhaseFor, type JourneyPhase } from "./phase.js";

describe("journeyPhaseFor", () => {
  it.each([
    [12, "PRE_ARRIVAL"],
    [1, "PRE_ARRIVAL"],
    [0, "ARRIVAL_DAY"],
    [-1, "FIRST_WEEK"],
    [-7, "FIRST_WEEK"],
    [-8, "SETTLING"],
  ] as [number, JourneyPhase][])("AC1: %i days → %s", (days, phase) => {
    expect(journeyPhaseFor(days).phase).toBe(phase);
  });

  it("AC2: arrival day weights FIRST_24_HOURS at 18", () => {
    expect(journeyPhaseFor(0).relevance("FIRST_24_HOURS")).toBe(18);
  });

  const TABLE: [number, PlanPhase, number][] = [
    [5, "BEFORE_ARRIVAL", 18],
    [5, "FIRST_24_HOURS", 6],
    [5, "FIRST_7_DAYS", 2],
    [5, "ONGOING", 0],
    [0, "BEFORE_ARRIVAL", 12],
    [0, "FIRST_24_HOURS", 18],
    [0, "FIRST_7_DAYS", 6],
    [0, "ONGOING", 0],
    [-3, "BEFORE_ARRIVAL", 8],
    [-3, "FIRST_24_HOURS", 14],
    [-3, "FIRST_7_DAYS", 18],
    [-3, "ONGOING", 4],
    [-30, "BEFORE_ARRIVAL", 4],
    [-30, "FIRST_24_HOURS", 6],
    [-30, "FIRST_7_DAYS", 10],
    [-30, "ONGOING", 12],
  ];
  it.each(TABLE)("relevance at %i days for %s is %i", (days, taskPhase, points) => {
    expect(journeyPhaseFor(days).relevance(taskPhase)).toBe(points);
  });

  it("focusPlanPhase per state", () => {
    expect(journeyPhaseFor(9).focusPlanPhase).toBe("BEFORE_ARRIVAL");
    expect(journeyPhaseFor(0).focusPlanPhase).toBe("FIRST_24_HOURS");
    expect(journeyPhaseFor(-2).focusPlanPhase).toBe("FIRST_7_DAYS");
    expect(journeyPhaseFor(-9).focusPlanPhase).toBe("ONGOING");
    expect(journeyPhaseFor(-9).heroKey).toBe("settling");
  });
});

describe("currentDayIndex", () => {
  it("AC3: arrival day is 1, six days later is 7", () => {
    expect(currentDayIndex(0)).toBe(1);
    expect(currentDayIndex(-6)).toBe(7);
  });

  it("AC4: outside the first week is null", () => {
    expect(currentDayIndex(3)).toBeNull();
    expect(currentDayIndex(-7)).toBeNull();
  });
});
