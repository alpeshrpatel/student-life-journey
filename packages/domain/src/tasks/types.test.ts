import { describe, expect, it } from "vitest";
import { PlanPhaseSchema, TaskStatusSchema } from "../index.js";
import { PRIORITY_ORDER, isValidDayIndex, type Priority } from "./types.js";

describe("task and plan types", () => {
  it("AC1: valid day indexes", () => {
    expect(isValidDayIndex("FIRST_7_DAYS", 3)).toBe(true);
    expect(isValidDayIndex("FIRST_7_DAYS", null)).toBe(false);
    expect(isValidDayIndex("ONGOING", null)).toBe(true);
  });

  it("AC2: schemas resolve from the package index", () => {
    expect(PlanPhaseSchema.options).toContain("FIRST_24_HOURS");
    expect(TaskStatusSchema.parse("DONE")).toBe("DONE");
  });

  it("AC3: rejects out-of-range or misplaced day indexes", () => {
    expect(isValidDayIndex("FIRST_7_DAYS", 8)).toBe(false);
    expect(isValidDayIndex("FIRST_7_DAYS", 0)).toBe(false);
    expect(isValidDayIndex("BEFORE_ARRIVAL", 1)).toBe(false);
  });

  it("PRIORITY_ORDER sorts CRITICAL first", () => {
    const sorted = (["LOW", "CRITICAL", "MEDIUM", "HIGH"] as Priority[]).sort(
      (a, b) => PRIORITY_ORDER[a] - PRIORITY_ORDER[b],
    );
    expect(sorted).toEqual(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
  });
});
