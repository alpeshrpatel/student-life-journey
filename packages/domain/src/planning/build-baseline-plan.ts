import { domainMessage } from "../i18n/index.js";
import type { HousingStatus, IsoDate, TransportPref } from "../relocation/types.js";
import { PlanPhaseSchema, type PlanDraft, type PlanTaskDraft } from "../tasks/types.js";
import { addDays } from "../time/dates.js";
import type { TemplateCondition } from "./template-types.js";
import { TASK_TEMPLATES } from "./templates.js";

export interface BaselinePlanInput {
  destination: string;
  arrivalDate: IsoDate;
  arrivalTime: string | null;
  housingStatus: HousingStatus;
  transportPrefs: readonly TransportPref[];
  locale: string;
}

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
  }
}

const PHASE_INDEX = Object.fromEntries(PlanPhaseSchema.options.map((phase, i) => [phase, i]));

/** Pure, deterministic baseline plan: the plan that stands when AI is unavailable. */
export function buildBaselinePlan(input: BaselinePlanInput): PlanDraft {
  const vars = { destination: input.destination };
  const tasks: PlanTaskDraft[] = TASK_TEMPLATES.filter((t) => templateApplies(t.when, input))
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
  return draft;
}

/** Canonical string of the fields that change the plan. The API hashes it (SHA-256) into plan.contextHash. */
export function planContextKey(input: BaselinePlanInput): string {
  return JSON.stringify([
    input.destination.trim().toLowerCase(),
    input.arrivalDate,
    input.arrivalTime,
    input.housingStatus,
    [...input.transportPrefs].sort(),
    input.locale,
  ]);
}
