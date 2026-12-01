import { describe, expect, it } from "vitest";
import { buildBaselinePlan, planContextKey } from "./build-baseline-plan.js";
import type { BaselinePlanInput } from "./build-baseline-plan.js";

const input = (over: Partial<BaselinePlanInput> = {}): BaselinePlanInput => ({
  destination: "Lisbon",
  arrivalDate: "2026-11-16",
  arrivalTime: "14:30",
  housingStatus: "SEARCHING",
  transportPrefs: ["PUBLIC_TRANSIT"],
  locale: "en",
  ...over,
});

describe("buildBaselinePlan", () => {
  it("AC1: searching + transit gives the dated tasks", () => {
    const { tasks } = buildBaselinePlan(input());
    expect(tasks.find((t) => t.templateKey === "before.housing.find")?.dueDate).toBe("2026-11-13");
    const day0 = tasks.filter((t) => t.phase === "FIRST_24_HOURS");
    expect(day0).toHaveLength(12);
    expect(day0.every((t) => t.dueDate === "2026-11-16")).toBe(true);
    const day4 = tasks.filter((t) => t.dayIndex === 4);
    expect(day4.length).toBeGreaterThan(0);
    expect(day4.every((t) => t.dueDate === "2026-11-19")).toBe(true);
  });

  it("AC2: is deterministic", () => {
    expect(buildBaselinePlan(input())).toEqual(buildBaselinePlan(input()));
  });

  it("AC3: SECURED drops housing.find and adds confirm_move_in", () => {
    const keys = buildBaselinePlan(input({ housingStatus: "SECURED" })).tasks.map(
      (t) => t.templateKey,
    );
    expect(keys).not.toContain("before.housing.find");
    expect(keys).toContain("before.housing.confirm_move_in");
  });

  it("SEARCHING has housing.find and no confirm_move_in", () => {
    const keys = buildBaselinePlan(input()).tasks.map((t) => t.templateKey);
    expect(keys).toContain("before.housing.find");
    expect(keys).not.toContain("before.housing.confirm_move_in");
  });

  it("AC4: WALKING only has no USES_* task", () => {
    const keys = buildBaselinePlan(input({ transportPrefs: ["WALKING"] })).tasks.map(
      (t) => t.templateKey,
    );
    expect(keys).not.toContain("week.d4.learn_transit");
    expect(keys).not.toContain("week.d4.bike_setup");
    expect(keys).not.toContain("week.d4.car_setup");
  });

  it("includes bike and car tasks when chosen", () => {
    const keys = buildBaselinePlan(input({ transportPrefs: ["BIKE", "CAR"] })).tasks.map(
      (t) => t.templateKey,
    );
    expect(keys).toContain("week.d4.bike_setup");
    expect(keys).toContain("week.d4.car_setup");
    expect(keys).not.toContain("week.d4.learn_transit");
  });

  it("sortOrder is strictly increasing", () => {
    const orders = buildBaselinePlan(input()).tasks.map((t) => t.sortOrder);
    for (let i = 1; i < orders.length; i++) {
      expect(orders[i]!).toBeGreaterThan(orders[i - 1]!);
    }
  });

  it("every task has a non-empty title and reason", () => {
    for (const t of buildBaselinePlan(input()).tasks) {
      expect(t.title.length, t.templateKey).toBeGreaterThan(0);
      expect(t.reason.length, t.templateKey).toBeGreaterThan(0);
      expect(t.title, t.templateKey).not.toMatch(/^task\./);
    }
  });

  it("summary names the destination and the count", () => {
    const plan = buildBaselinePlan(input());
    expect(plan.summary).toContain("Lisbon");
    expect(plan.summary).toContain(String(plan.tasks.length));
    expect(plan.summary).toContain("Housing comes first");
    expect(buildBaselinePlan(input({ housingStatus: "SECURED" })).summary).not.toContain(
      "Housing comes first",
    );
  });

  it("falls back to English for an unknown locale", () => {
    expect(buildBaselinePlan(input({ locale: "xx" }))).toEqual(buildBaselinePlan(input()));
  });

  it("does not shift due dates when arrival is in the past", () => {
    const { tasks } = buildBaselinePlan(input({ arrivalDate: "2020-01-10" }));
    expect(tasks.find((t) => t.templateKey === "before.housing.find")?.dueDate).toBe("2020-01-07");
  });
});

describe("planContextKey", () => {
  it("AC5: differs when only arrivalTime differs", () => {
    expect(planContextKey(input({ arrivalTime: "09:00" }))).not.toBe(
      planContextKey(input({ arrivalTime: "14:30" })),
    );
  });

  it("ignores destination case, spacing and preference order", () => {
    expect(
      planContextKey(input({ destination: "  LISBON ", transportPrefs: ["CAR", "BIKE"] })),
    ).toBe(planContextKey(input({ destination: "lisbon", transportPrefs: ["BIKE", "CAR"] })));
  });
});
