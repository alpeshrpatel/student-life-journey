import { describe, expect, it } from "vitest";
import { PRIORITY_ORDER, PlanPhaseSchema, TaskStatusSchema, isValidDayIndex } from "../index.js";
import type { Priority } from "../index.js";

describe("isValidDayIndex", () => {
  it("accepts 1..7 for FIRST_7_DAYS and null elsewhere", () => {
    expect(isValidDayIndex("FIRST_7_DAYS", 3)).toBe(true);
    expect(isValidDayIndex("ONGOING", null)).toBe(true);
  });
  it("rejects null for FIRST_7_DAYS", () => {
    expect(isValidDayIndex("FIRST_7_DAYS", null)).toBe(false);
  });
  it("rejects out-of-range days and a day on other phases", () => {
    expect(isValidDayIndex("FIRST_7_DAYS", 8)).toBe(false);
    expect(isValidDayIndex("FIRST_7_DAYS", 0)).toBe(false);
    expect(isValidDayIndex("BEFORE_ARRIVAL", 1)).toBe(false);
  });
});

describe("exports", () => {
  it("resolves the phase and status schemas", () => {
    expect(PlanPhaseSchema.options).toHaveLength(4);
    expect(TaskStatusSchema.options).toEqual(["OPEN", "DONE", "DISMISSED"]);
  });
  it("PRIORITY_ORDER sorts CRITICAL first", () => {
    const sorted = (Object.keys(PRIORITY_ORDER) as Priority[]).sort(
      (a, b) => PRIORITY_ORDER[a] - PRIORITY_ORDER[b],
    );
    expect(sorted).toEqual(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
  });
});
