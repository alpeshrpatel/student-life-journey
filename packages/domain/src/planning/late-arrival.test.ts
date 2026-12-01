import { describe, expect, it } from "vitest";
import { buildBaselinePlan, type BaselinePlanInput } from "./build-baseline-plan.js";
import { LATE_ARRIVAL_TONIGHT_KEYS, applyLateArrival, isLateArrival } from "./late-arrival.js";
import { TASK_TEMPLATES } from "./templates.js";

const INPUT: BaselinePlanInput = {
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "23:30",
  housingStatus: "SEARCHING",
  transportPrefs: ["PUBLIC_TRANSIT"],
  locale: "en",
};

describe("isLateArrival", () => {
  it.each([
    ["05:59", true],
    ["06:00", false],
    ["20:59", false],
    ["21:00", true],
    ["00:00", true],
    [null, false],
  ] as [string | null, boolean][])("%s → %s", (time, late) => {
    expect(isLateArrival(time)).toBe(late);
  });
});

describe("applyLateArrival", () => {
  it("tonight keys exist in the templates", () => {
    const keys = TASK_TEMPLATES.map((t) => t.key);
    for (const key of LATE_ARRIVAL_TONIGHT_KEYS) expect(keys).toContain(key);
    expect(LATE_ARRIVAL_TONIGHT_KEYS).toHaveLength(6);
  });

  it("AC1: pharmacy and grocery move to tomorrow; the six tonight tasks stay", () => {
    const draft = buildBaselinePlan(INPUT);
    const due = (key: string) => draft.tasks.find((t) => t.templateKey === key)?.dueDate;
    expect(due("day0.find_pharmacy")).toBe("2026-11-17");
    expect(due("day0.find_grocery")).toBe("2026-11-17");
    for (const key of LATE_ARRIVAL_TONIGHT_KEYS) expect(due(key), key).toBe("2026-11-16");
    expect(draft.tasks.find((t) => t.templateKey === "day0.find_grocery")?.reason).toMatch(
      / Do this tomorrow morning — you arrive late\.$/,
    );
  });

  it("AC2: food and water becomes critical; the summary ends with the late sentence", () => {
    const draft = buildBaselinePlan(INPUT);
    expect(draft.tasks.find((t) => t.templateKey === "day0.food_and_water")?.priority).toBe(
      "CRITICAL",
    );
    expect(draft.summary.endsWith(" You arrive late, so tonight is only the essentials.")).toBe(
      true,
    );
  });

  it("AC3: daytime or unknown arrival leaves the draft unchanged", () => {
    for (const arrivalTime of ["15:40", null]) {
      const input = { ...INPUT, arrivalTime };
      const draft = buildBaselinePlan(input);
      expect(applyLateArrival(draft, input)).toBe(draft);
      expect(draft.summary).not.toContain("arrive late");
    }
  });

  it("AC4: keys, phases and sortOrder are unchanged", () => {
    const late = buildBaselinePlan(INPUT).tasks;
    const normal = buildBaselinePlan({ ...INPUT, arrivalTime: "15:40" }).tasks;
    const shape = (tasks: typeof late) => tasks.map((t) => [t.templateKey, t.phase, t.sortOrder]);
    expect(shape(late)).toEqual(shape(normal));
  });
});
