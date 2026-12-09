import type { TaskTemplate } from "./template-types.js";

/**
 * Steps that depend on the five start-flow answers (ADR-0034). They sit apart from the baseline
 * templates, so the baseline counts and keys stay as they were, and a person with no answers gets
 * exactly the baseline plan. None is visa, legal or financial advice: they are things to find out,
 * ask for, or write down.
 */
export const INTAKE_TEMPLATES: readonly TaskTemplate[] = Object.freeze([
  // Study
  {
    key: "intake.study.orientation",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "DAILY_LIVING",
    priority: "MEDIUM",
    estimateMinutes: 20,
    dueOffsetDays: -7,
    when: "PURPOSE_STUDY",
    order: 20,
  },
  {
    key: "intake.study.first_class_route",
    phase: "FIRST_7_DAYS",
    dayIndex: 3,
    category: "TRANSPORT",
    priority: "MEDIUM",
    estimateMinutes: 40,
    dueOffsetDays: 2,
    when: "PURPOSE_STUDY",
    order: 20,
  },
  // Work: a job is waiting
  {
    key: "intake.work.first_day_details",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "DAILY_LIVING",
    priority: "HIGH",
    estimateMinutes: 15,
    dueOffsetDays: -3,
    when: "WORK_OFFER",
    order: 21,
  },
  {
    key: "intake.work.commute_test",
    phase: "FIRST_7_DAYS",
    dayIndex: 4,
    category: "TRANSPORT",
    priority: "HIGH",
    estimateMinutes: 60,
    dueOffsetDays: 3,
    when: "WORK_OFFER",
    order: 20,
  },
  // Work: still looking
  {
    key: "intake.work.refresh_profile",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "DAILY_LIVING",
    priority: "MEDIUM",
    estimateMinutes: 45,
    dueOffsetDays: -7,
    when: "WORK_HUNTING",
    order: 22,
  },
  {
    key: "intake.work.local_network",
    phase: "ONGOING",
    dayIndex: null,
    category: "DAILY_LIVING",
    priority: "MEDIUM",
    estimateMinutes: 60,
    dueOffsetDays: 14,
    when: "WORK_HUNTING",
    order: 21,
  },
  // Work: starting a business
  {
    key: "intake.work.workspace",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "DAILY_LIVING",
    priority: "MEDIUM",
    estimateMinutes: 30,
    dueOffsetDays: -5,
    when: "WORK_BUSINESS",
    order: 23,
  },
  // Company
  {
    key: "intake.together.share_plan",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "DAILY_LIVING",
    priority: "MEDIUM",
    estimateMinutes: 15,
    dueOffsetDays: -4,
    when: "WITH_OTHERS",
    order: 24,
  },
  // Money to work with
  {
    key: "intake.money.fixed_costs",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "MONEY",
    priority: "HIGH",
    estimateMinutes: 30,
    dueOffsetDays: -5,
    when: "FUNDS_TIGHT",
    order: 25,
  },
  {
    key: "intake.money.cheap_groceries",
    phase: "FIRST_7_DAYS",
    dayIndex: 3,
    category: "FOOD",
    priority: "MEDIUM",
    estimateMinutes: 45,
    dueOffsetDays: 2,
    when: "FUNDS_TIGHT",
    order: 22,
  },
  // Short notice
  {
    key: "intake.rush.top_three",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "TRAVEL",
    priority: "HIGH",
    estimateMinutes: 15,
    dueOffsetDays: null,
    when: "SHORT_NOTICE",
    order: 26,
  },
]);
