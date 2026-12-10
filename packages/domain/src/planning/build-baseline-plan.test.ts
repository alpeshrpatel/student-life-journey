import { describe, expect, it } from "vitest";
import {
  buildBaselinePlan,
  planContextKey,
  TEMPLATE_SET,
  type BaselinePlanInput,
} from "./build-baseline-plan.js";
import { isDocumentKey } from "./move-templates.js";
import { TASK_TEMPLATES } from "./templates.js";

const INPUT: BaselinePlanInput = {
  origin: "India",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  housingStatus: "SEARCHING",
  transportPrefs: ["PUBLIC_TRANSIT"],
  locale: "en",
};

const keyOf = (draft: ReturnType<typeof buildBaselinePlan>) =>
  draft.tasks.map((task) => task.templateKey);

describe("buildBaselinePlan", () => {
  it("AC1: due dates follow the arrival date", () => {
    const draft = buildBaselinePlan(INPUT);
    expect(draft.tasks.find((t) => t.templateKey === "before.housing.find")?.dueDate).toBe(
      "2026-11-13",
    );
    const day0 = draft.tasks.filter((t) => t.phase === "FIRST_24_HOURS");
    expect(day0.map((t) => t.templateKey)).toEqual([
      "move.day0.entry_record",
      "day0.essentials_nearby",
    ]);
    expect(day0.every((t) => t.dueDate === "2026-11-16")).toBe(true);
    const day4 = draft.tasks.filter((t) => t.dayIndex === 4);
    expect(day4.length).toBeGreaterThan(0);
    expect(day4.every((t) => t.dueDate === "2026-11-19")).toBe(true);
    expect(keyOf(draft)).toContain("week.d4.transit_pass");
  });

  it("AC2: pure and deterministic", () => {
    expect(buildBaselinePlan(INPUT)).toEqual(buildBaselinePlan({ ...INPUT }));
  });

  it("AC3: secured housing confirms the move-in instead of searching", () => {
    const keys = keyOf(buildBaselinePlan({ ...INPUT, housingStatus: "SECURED" }));
    expect(keys).not.toContain("before.housing.find");
    expect(keys).toContain("before.housing.confirm_move_in");
  });

  it("AC4: walking only means no transport-condition templates", () => {
    const keys = keyOf(buildBaselinePlan({ ...INPUT, transportPrefs: ["WALKING"] }));
    const conditional = TASK_TEMPLATES.filter((t) => t.when.startsWith("USES_")).map((t) => t.key);
    expect(conditional.length).toBe(2);
    for (const key of conditional) expect(keys).not.toContain(key);
    expect(keyOf(buildBaselinePlan({ ...INPUT, transportPrefs: [] }))).not.toContain(
      "week.d4.transit_pass",
    );
  });

  it("an international move gets visa, passport and registration steps; a domestic one does not", () => {
    const abroad = keyOf(buildBaselinePlan(INPUT));
    for (const key of [
      "move.before.visa",
      "docs.passport",
      "move.week.register",
      "move.settle.tax_id",
    ]) {
      expect(abroad).toContain(key);
    }
    expect(abroad).not.toContain("move.before.address_change");
    const home = keyOf(buildBaselinePlan({ ...INPUT, origin: "Austin, TX" }));
    expect(home).not.toContain("move.before.visa");
    expect(home).not.toContain("docs.passport");
    expect(home).not.toContain("settle.d14.local_sim");
    expect(home).toContain("move.before.address_change");
    // A route Landed cannot read still gets the international steps.
    expect(keyOf(buildBaselinePlan({ ...INPUT, origin: "Atlantis" }))).toContain(
      "move.before.visa",
    );
  });

  it("stays short: under 30 to-dos with every answer at once, about 20 for a typical student", () => {
    const todos = (draft: ReturnType<typeof buildBaselinePlan>) =>
      draft.tasks.filter((t) => !isDocumentKey(t.templateKey)).length;
    expect(
      todos(
        buildBaselinePlan({
          ...INPUT,
          intake: {
            purpose: "STUDY",
            work: "STUDENT",
            companions: "SOLO",
            takeoff: "1_3_MONTHS",
            fund: "5K_15K",
          },
        }),
      ),
    ).toBeLessThanOrEqual(21);
    const draft = buildBaselinePlan({
      ...INPUT,
      transportPrefs: ["PUBLIC_TRANSIT", "CAR", "BIKE"],
      housingStatus: "SECURED",
      intake: {
        purpose: "STUDY",
        work: "OFFER",
        companions: "FAMILY",
        takeoff: "UNDER_1_MONTH",
        fund: "UNDER_5K",
      },
    });
    expect(todos(draft)).toBeLessThan(30);
  });

  it("the route and the template set are part of the context key", () => {
    expect(planContextKey(INPUT)).not.toBe(planContextKey({ ...INPUT, origin: "Phoenix, AZ" }));
    expect(planContextKey(INPUT)).toContain(TEMPLATE_SET);
  });

  it("AC5: arrival time changes the context key; preference order does not", () => {
    expect(planContextKey(INPUT)).not.toBe(planContextKey({ ...INPUT, arrivalTime: "22:00" }));
    expect(planContextKey({ ...INPUT, transportPrefs: ["BIKE", "CAR"] })).toBe(
      planContextKey({ ...INPUT, transportPrefs: ["CAR", "BIKE"], destination: " phoenix " }),
    );
  });

  it("sortOrder is strictly increasing", () => {
    const orders = buildBaselinePlan({
      ...INPUT,
      transportPrefs: ["PUBLIC_TRANSIT", "BIKE", "CAR"],
    }).tasks.map((t) => t.sortOrder);
    for (let i = 1; i < orders.length; i++) expect(orders[i]).toBeGreaterThan(orders[i - 1] ?? 0);
  });

  it("every task has a non-empty title and reason", () => {
    for (const task of buildBaselinePlan(INPUT).tasks) {
      expect(task.title.trim(), task.templateKey).not.toBe("");
      expect(task.reason.trim(), task.templateKey).not.toBe("");
      expect(task.title).not.toContain("{");
    }
  });

  it("summary names the destination; unknown locale falls back to English", () => {
    const draft = buildBaselinePlan({ ...INPUT, locale: "xx" });
    expect(draft.summary).toContain("Phoenix");
    expect(draft.summary).toContain(`${String(draft.tasks.length)} steps`);
    expect(draft.summary).toContain("Housing comes first");
  });
});
