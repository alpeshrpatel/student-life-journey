import { describe, expect, it } from "vitest";
import { buildBaselinePlan } from "./build-baseline-plan.js";
import type { BaselinePlanInput } from "./build-baseline-plan.js";
import { LATE_ARRIVAL_TONIGHT_KEYS, applyLateArrival, isLateArrival } from "./late-arrival.js";
import { TASK_TEMPLATES } from "./templates.js";

const input = (arrivalTime: string | null): BaselinePlanInput => ({
  destination: "Lisbon",
  arrivalDate: "2026-11-16",
  arrivalTime,
  housingStatus: "SEARCHING",
  transportPrefs: ["PUBLIC_TRANSIT"],
  locale: "en",
});

describe("isLateArrival", () => {
  it.each<[string | null, boolean]>([
    ["05:59", true],
    ["06:00", false],
    ["20:59", false],
    ["21:00", true],
    ["23:59", true],
    ["00:00", true],
    [null, false],
  ])("%s -> %s", (time, expected) => {
    expect(isLateArrival(time)).toBe(expected);
  });
});

describe("LATE_ARRIVAL_TONIGHT_KEYS", () => {
  it("only lists keys that exist as FIRST_24_HOURS templates", () => {
    const keys = TASK_TEMPLATES.filter((t) => t.phase === "FIRST_24_HOURS").map((t) => t.key);
    for (const key of LATE_ARRIVAL_TONIGHT_KEYS) expect(keys).toContain(key);
    expect(LATE_ARRIVAL_TONIGHT_KEYS).toHaveLength(6);
  });
});

describe("late arrival in the plan", () => {
  const late = buildBaselinePlan(input("23:30"));
  const normal = buildBaselinePlan(input("15:40"));
  const find = (draft: typeof late, key: string) => draft.tasks.find((t) => t.templateKey === key);

  it("AC1: moves pharmacy and grocery to the next day, keeps the six tonight tasks", () => {
    expect(find(late, "day0.locate_pharmacy")?.dueDate).toBe("2026-11-17");
    expect(find(late, "day0.locate_grocery")?.dueDate).toBe("2026-11-17");
    for (const key of LATE_ARRIVAL_TONIGHT_KEYS) {
      expect(find(late, key)?.dueDate, key).toBe("2026-11-16");
    }
  });

  it("AC1: the moved tasks name the reason, the tonight tasks do not", () => {
    expect(find(late, "day0.locate_pharmacy")?.reason).toContain("Do this tomorrow morning");
    expect(find(late, "day0.reach_accommodation")?.reason).not.toContain("tomorrow morning");
  });

  it("AC2: food and water is CRITICAL and the summary ends with the late sentence", () => {
    expect(find(late, "day0.food_and_water")?.priority).toBe("CRITICAL");
    expect(late.summary.endsWith(" You arrive late, so tonight is only the essentials.")).toBe(
      true,
    );
  });

  it("AC3: 15:40 and null leave the draft unchanged", () => {
    expect(applyLateArrival(normal, input("15:40"))).toEqual(normal);
    expect(applyLateArrival(normal, input(null))).toEqual(normal);
    expect(normal.summary).not.toContain("arrive late");
    expect(find(normal, "day0.food_and_water")?.priority).toBe("HIGH");
  });

  it("AC4: keys, phases and sortOrder are the same as the normal draft", () => {
    const shape = (draft: typeof late) =>
      draft.tasks.map((t) => [t.templateKey, t.phase, t.sortOrder]);
    expect(shape(late)).toEqual(shape(normal));
  });
});
