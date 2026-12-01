import { describe, expect, it } from "vitest";
import { currentDayIndex, journeyPhaseFor } from "../index.js";
import type { JourneyPhase, PlanPhase } from "../index.js";

describe("journeyPhaseFor", () => {
  it.each<[number, JourneyPhase]>([
    [12, "PRE_ARRIVAL"],
    [1, "PRE_ARRIVAL"],
    [0, "ARRIVAL_DAY"],
    [-1, "FIRST_WEEK"],
    [-7, "FIRST_WEEK"],
    [-8, "SETTLING"],
    [-100, "SETTLING"],
  ])("days %i -> %s", (days, phase) => {
    expect(journeyPhaseFor(days).phase).toBe(phase);
  });

  it("focusPlanPhase and heroKey per state", () => {
    const rows: [number, PlanPhase, string][] = [
      [5, "BEFORE_ARRIVAL", "preArrival"],
      [0, "FIRST_24_HOURS", "arrivalDay"],
      [-3, "FIRST_7_DAYS", "firstWeek"],
      [-30, "ONGOING", "settling"],
    ];
    for (const [days, focus, hero] of rows) {
      const s = journeyPhaseFor(days);
      expect(s.focusPlanPhase).toBe(focus);
      expect(s.heroKey).toBe(hero);
    }
  });
});

const TABLE: Record<number, [number, number, number, number]> = {
  5: [18, 6, 2, 0],
  0: [12, 18, 6, 0],
  [-3]: [8, 14, 18, 4],
  [-30]: [4, 6, 10, 12],
};
const COLUMNS: PlanPhase[] = ["BEFORE_ARRIVAL", "FIRST_24_HOURS", "FIRST_7_DAYS", "ONGOING"];

describe("relevance table", () => {
  const cases = Object.entries(TABLE).flatMap(([days, row]) =>
    COLUMNS.map((col, i) => [Number(days), col, row[i]] as const),
  );
  it.each(cases)("days %i, task phase %s -> %i", (days, col, expected) => {
    expect(journeyPhaseFor(days).relevance(col)).toBe(expected);
  });
});

describe("currentDayIndex", () => {
  it.each<[number, number | null]>([
    [0, 1],
    [-6, 7],
    [-1, 2],
    [3, null],
    [-7, null],
  ])("days %i -> %s", (days, expected) => {
    expect(currentDayIndex(days)).toBe(expected);
  });
});
