import { describe, expect, it } from "vitest";
import { en } from "../i18n/en.js";
import { isValidDayIndex } from "../tasks/types.js";
import {
  buildBaselinePlan,
  type BaselinePlanInput,
  planContextKey,
  templateApplies,
} from "./build-baseline-plan.js";
import { INTAKE_TEMPLATES } from "./intake-templates.js";
import type { PlanIntake } from "./plan-input.js";
import { TASK_TEMPLATES } from "./templates.js";

const BASE: BaselinePlanInput = {
  destination: "Toronto, Canada",
  arrivalDate: "2027-04-20",
  arrivalTime: "14:00",
  housingStatus: "SEARCHING",
  transportPrefs: ["PUBLIC_TRANSIT"],
  locale: "en",
};
const ANSWERS: PlanIntake = {
  purpose: "FRESH_START",
  work: "NOT_WORKING",
  companions: "FRIENDS",
  takeoff: "6_PLUS_MONTHS",
  fund: "15K_50K",
};
const keys = (intake: PlanIntake | null) =>
  buildBaselinePlan({ ...BASE, intake })
    .tasks.map((t) => t.templateKey)
    .filter((k) => k.startsWith("intake."));

describe("plans shaped by the start-flow answers", () => {
  it("someone with no answers gets exactly the baseline plan", () => {
    expect(buildBaselinePlan({ ...BASE, intake: null })).toEqual(buildBaselinePlan(BASE));
    expect(keys(null)).toEqual([]);
    expect(keys(ANSWERS)).toEqual([]);
  });

  it("a student gets campus steps, also when the work answer is Student", () => {
    const study = [
      "intake.study.first_class_route",
      "intake.study.orientation",
      "intake.study.student_offers",
    ];
    expect(keys({ ...ANSWERS, purpose: "STUDY" }).sort()).toEqual(study);
    expect(keys({ ...ANSWERS, work: "STUDENT" }).sort()).toEqual(study);
  });

  it("each work answer brings its own steps", () => {
    expect(keys({ ...ANSWERS, work: "OFFER" }).sort()).toEqual([
      "intake.work.commute_test",
      "intake.work.first_day_details",
    ]);
    expect(keys({ ...ANSWERS, work: "JOB_HUNTING" }).sort()).toEqual([
      "intake.work.local_network",
      "intake.work.quiet_workplace",
      "intake.work.refresh_profile",
    ]);
    expect(keys({ ...ANSWERS, work: "STARTING_BUSINESS" })).toEqual(["intake.work.workspace"]);
    expect(keys({ ...ANSWERS, purpose: "BUSINESS" })).toEqual(["intake.work.workspace"]);
  });

  it("company, money and notice change the plan", () => {
    expect(keys({ ...ANSWERS, companions: "SOLO" })).toEqual(["intake.solo.keep_in_touch"]);
    for (const companions of ["PARTNER", "FAMILY"] as const) {
      expect(keys({ ...ANSWERS, companions }).sort()).toEqual([
        "intake.together.share_plan",
        "intake.together.split_week",
      ]);
    }
    expect(keys({ ...ANSWERS, fund: "UNDER_5K" }).sort()).toEqual([
      "intake.money.cheap_groceries",
      "intake.money.fixed_costs",
    ]);
    expect(keys({ ...ANSWERS, takeoff: "UNDER_1_MONTH" })).toEqual(["intake.rush.top_three"]);
  });

  it("every template has copy, a valid day, a unique key and a condition that can be met", () => {
    const all = [...TASK_TEMPLATES, ...INTAKE_TEMPLATES].map((t) => t.key);
    expect(new Set(all).size).toBe(all.length);
    const conditions = new Set(INTAKE_TEMPLATES.map((t) => t.when));
    for (const t of INTAKE_TEMPLATES) {
      expect(en[`task.${t.key}.title`], t.key).toBeTruthy();
      expect(en[`task.${t.key}.reason`], t.key).toBeTruthy();
      expect(isValidDayIndex(t.phase, t.dayIndex), t.key).toBe(true);
    }
    expect(conditions.size).toBe(8);
    // each condition is true for at least one set of answers
    const everyAnswer: PlanIntake[] = [
      { ...ANSWERS, purpose: "STUDY" },
      { ...ANSWERS, work: "OFFER" },
      { ...ANSWERS, work: "JOB_HUNTING" },
      { ...ANSWERS, work: "STARTING_BUSINESS" },
      { ...ANSWERS, companions: "PARTNER" },
      { ...ANSWERS, companions: "SOLO" },
      { ...ANSWERS, fund: "UNDER_5K" },
      { ...ANSWERS, takeoff: "UNDER_1_MONTH" },
    ];
    for (const when of conditions) {
      expect(
        everyAnswer.some((intake) => templateApplies(when, { ...BASE, intake })),
        when,
      ).toBe(true);
    }
  });

  it("the copy gives no visa, legal, tax or investment advice", () => {
    const banned = /\b(visa|immigration|permit|lawyer|legal|tax|loan|invest|insurance|mortgage)\b/i;
    for (const t of INTAKE_TEMPLATES) {
      for (const part of ["title", "reason"]) {
        const text = en[`task.${t.key}.${part}`] ?? "";
        expect(text, t.key).not.toMatch(banned);
        expect(text, t.key).not.toMatch(/[$€£¥₹]|https?:/);
      }
    }
  });

  it("the context key is unchanged without answers and changes with them", () => {
    expect(planContextKey({ ...BASE, intake: null })).toBe(planContextKey(BASE));
    expect(planContextKey({ ...BASE, intake: ANSWERS })).not.toBe(planContextKey(BASE));
    expect(planContextKey({ ...BASE, intake: ANSWERS })).not.toBe(
      planContextKey({ ...BASE, intake: { ...ANSWERS, fund: "UNDER_5K" } }),
    );
  });

  it("sort orders stay strictly increasing with every answer at once", () => {
    const orders = buildBaselinePlan({
      ...BASE,
      intake: {
        purpose: "STUDY",
        work: "OFFER",
        companions: "PARTNER",
        takeoff: "UNDER_1_MONTH",
        fund: "UNDER_5K",
      },
    }).tasks.map((t) => t.sortOrder);
    for (let i = 1; i < orders.length; i++) expect(orders[i]).toBeGreaterThan(orders[i - 1] ?? 0);
  });
});
