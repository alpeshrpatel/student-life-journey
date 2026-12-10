import type { PlanPhase, Priority, TaskCategory } from "../tasks/types.js";
import type { TaskTemplate, TemplateCondition } from "./template-types.js";

/**
 * Steps that depend on the route (Dec 9 2026, Amar: "if travelling internationally then
 * requirements change"). `move.` keys are to-dos; `docs.` keys are papers to have ready and show
 * on the Documents tab instead of the task list. Text lives in `i18n/en.ts`. Landed points to
 * official sources for visas and permits; it never says which one a person qualifies for.
 */
function step(
  key: string,
  phase: PlanPhase,
  category: TaskCategory,
  priority: Priority,
  estimateMinutes: number | null,
  dueOffsetDays: number | null,
  when: TemplateCondition,
  order: number,
  dayIndex: number | null = null,
): TaskTemplate {
  return { key, phase, dayIndex, category, priority, estimateMinutes, dueOffsetDays, when, order };
}

export const MOVE_TEMPLATES: readonly TaskTemplate[] = Object.freeze([
  // International: weeks before
  step("move.before.visa", "BEFORE_ARRIVAL", "TRAVEL", "CRITICAL", 60, -60, "INTERNATIONAL", 0),
  step(
    "move.before.health_cover",
    "BEFORE_ARRIVAL",
    "HEALTH",
    "HIGH",
    30,
    -21,
    "INTERNATIONAL",
    11,
  ),
  step("move.before.money_abroad", "BEFORE_ARRIVAL", "MONEY", "HIGH", 30, -14, "INTERNATIONAL", 12),
  // International: arrival and first week
  step("move.day0.entry_record", "FIRST_24_HOURS", "TRAVEL", "CRITICAL", 10, 0, "INTERNATIONAL", 1),
  step("move.week.register", "FIRST_7_DAYS", "TRAVEL", "HIGH", 60, 2, "INTERNATIONAL", 1, 3),
  step("move.settle.tax_id", "ONGOING", "MONEY", "HIGH", 45, 14, "INTERNATIONAL", 1),
  // Domestic: things a move inside one country changes
  step(
    "move.before.address_change",
    "BEFORE_ARRIVAL",
    "DAILY_LIVING",
    "HIGH",
    30,
    -7,
    "DOMESTIC",
    13,
  ),
  step("move.settle.licence_and_vote", "ONGOING", "TRANSPORT", "MEDIUM", 45, 30, "DOMESTIC", 2),
  // Documents (Documents tab)
  step("docs.passport", "BEFORE_ARRIVAL", "TRAVEL", "CRITICAL", 15, -60, "INTERNATIONAL", 30),
  step("docs.visa_approval", "BEFORE_ARRIVAL", "TRAVEL", "CRITICAL", 10, -7, "INTERNATIONAL", 31),
  step("docs.admission", "BEFORE_ARRIVAL", "TRAVEL", "HIGH", 10, -14, "PURPOSE_STUDY", 32),
  step("docs.academic_records", "BEFORE_ARRIVAL", "TRAVEL", "MEDIUM", 20, -14, "PURPOSE_STUDY", 33),
  step("docs.job_offer", "BEFORE_ARRIVAL", "TRAVEL", "HIGH", 10, -14, "WORK_OFFER", 34),
  step("docs.proof_of_funds", "BEFORE_ARRIVAL", "MONEY", "HIGH", 20, -30, "INTERNATIONAL", 35),
  step("docs.family_records", "BEFORE_ARRIVAL", "TRAVEL", "MEDIUM", 20, -21, "WITH_OTHERS", 36),
  step("docs.driving_licence", "BEFORE_ARRIVAL", "TRANSPORT", "MEDIUM", 15, -14, "USES_CAR", 37),
  step("docs.lease", "BEFORE_ARRIVAL", "HOUSING", "HIGH", 5, -3, "HOUSING_SECURED", 38),
]);

/** Template keys whose tasks are papers to gather: the Documents tab lists them, Tasks does not. */
export function isDocumentKey(templateKey: string | null): boolean {
  if (templateKey === null) return false;
  return (
    templateKey.startsWith("docs.") ||
    templateKey.startsWith("before.docs.") ||
    templateKey === "before.travel.documents_copies"
  );
}
