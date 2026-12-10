import { domainMessage } from "../i18n/index.js";
import { PlanPhaseSchema, type PlanDraft, type PlanTaskDraft } from "../tasks/types.js";
import { addDays } from "../time/dates.js";
import { applyLateArrival } from "./late-arrival.js";
import type { BaselinePlanInput } from "./plan-input.js";
import type { TemplateCondition } from "./template-types.js";
import { moveScope } from "../content/countries.js";
import { INTAKE_TEMPLATES } from "./intake-templates.js";
import { MOVE_TEMPLATES } from "./move-templates.js";
import { TASK_TEMPLATES } from "./templates.js";

export type { BaselinePlanInput } from "./plan-input.js";

export function templateApplies(when: TemplateCondition, input: BaselinePlanInput): boolean {
  switch (when) {
    case "ALWAYS":
      return true;
    case "HOUSING_SEARCHING":
      return input.housingStatus === "SEARCHING";
    case "HOUSING_SECURED":
      return input.housingStatus === "SECURED";
    case "USES_TRANSIT":
      return input.transportPrefs.includes("PUBLIC_TRANSIT");
    case "USES_BIKE":
      return input.transportPrefs.includes("BIKE");
    case "USES_CAR":
      return input.transportPrefs.includes("CAR");
    case "PURPOSE_STUDY":
      return input.intake?.purpose === "STUDY" || input.intake?.work === "STUDENT";
    case "WORK_OFFER":
      return input.intake?.work === "OFFER";
    case "WORK_HUNTING":
      return input.intake?.work === "JOB_HUNTING";
    case "WORK_BUSINESS":
      return input.intake?.work === "STARTING_BUSINESS" || input.intake?.purpose === "BUSINESS";
    case "WITH_OTHERS":
      return input.intake?.companions === "PARTNER" || input.intake?.companions === "FAMILY";
    case "SOLO":
      return input.intake?.companions === "SOLO";
    case "FUNDS_TIGHT":
      return input.intake?.fund === "UNDER_5K";
    case "SHORT_NOTICE":
      return input.intake?.takeoff === "UNDER_1_MONTH";
    case "INTERNATIONAL":
      return moveScope(input.origin ?? "", input.destination) !== "DOMESTIC";
    case "DOMESTIC":
      return moveScope(input.origin ?? "", input.destination) === "DOMESTIC";
  }
}

const PHASE_INDEX = Object.fromEntries(PlanPhaseSchema.options.map((phase, i) => [phase, i]));

/** Pure, deterministic baseline plan: the plan that stands when AI is unavailable. */
export function buildBaselinePlan(input: BaselinePlanInput): PlanDraft {
  const vars = { destination: input.destination };
  const tasks: PlanTaskDraft[] = [...TASK_TEMPLATES, ...MOVE_TEMPLATES, ...INTAKE_TEMPLATES]
    .filter((t) => templateApplies(t.when, input))
    .map((t) => ({
      templateKey: t.key,
      title: domainMessage(input.locale, `task.${t.key}.title`, vars),
      reason: domainMessage(input.locale, `task.${t.key}.reason`, vars),
      priority: t.priority,
      phase: t.phase,
      dayIndex: t.dayIndex,
      category: t.category,
      estimateMinutes: t.estimateMinutes,
      dueDate: t.dueOffsetDays === null ? null : addDays(input.arrivalDate, t.dueOffsetDays),
      sortOrder: (PHASE_INDEX[t.phase] ?? 0) * 1000 + (t.dayIndex ?? 0) * 100 + t.order,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const summaryKey =
    input.housingStatus === "SEARCHING" ? "plan.summary.searching" : "plan.summary.secured";
  const draft: PlanDraft = {
    summary: domainMessage(input.locale, summaryKey, { ...vars, count: tasks.length }),
    tasks,
  };
  return applyLateArrival(draft, input);
}

/**
 * Bumped when the template set changes, so every saved plan's hash goes stale once and the API
 * refreshes it on the next visit (done tasks stay done, dropped steps are dismissed).
 */
export const TEMPLATE_SET = "2026-12-09";

/** Canonical string of the fields that change the plan. The API hashes it (SHA-256) into plan.contextHash. */
export function planContextKey(input: BaselinePlanInput): string {
  const base = [
    TEMPLATE_SET,
    moveScope(input.origin ?? "", input.destination),
    input.destination.trim().toLowerCase(),
    input.arrivalDate,
    input.arrivalTime,
    input.housingStatus,
    [...input.transportPrefs].sort(),
    input.locale,
  ];
  // Answers are appended only when present.
  const { intake } = input;
  return JSON.stringify(
    intake == null
      ? base
      : [...base, [intake.purpose, intake.work, intake.companions, intake.takeoff, intake.fund]],
  );
}
