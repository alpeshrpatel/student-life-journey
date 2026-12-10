import type { PlanPhase, Priority, TaskCategory } from "../tasks/types.js";

/** USES_TRANSIT = PUBLIC_TRANSIT in transportPrefs. */
export type TemplateCondition =
  | "ALWAYS"
  | "HOUSING_SEARCHING"
  | "HOUSING_SECURED"
  | "USES_TRANSIT"
  | "USES_BIKE"
  | "USES_CAR"
  // The five start-flow answers (ADR-0034). All are false when the person gave none.
  | "PURPOSE_STUDY"
  | "WORK_OFFER"
  | "WORK_HUNTING"
  | "WORK_BUSINESS"
  | "WITH_OTHERS"
  | "SOLO"
  | "FUNDS_TIGHT"
  | "SHORT_NOTICE"
  // The route (Dec 9 2026): DOMESTIC when both ends are in one country; anything else counts as
  // INTERNATIONAL, so a place Landed cannot read still gets the passport and visa steps.
  | "INTERNATIONAL"
  | "DOMESTIC";

export interface TaskTemplate {
  /** Stable, e.g. "before.housing.find"; never renamed once shipped. */
  key: string;
  phase: PlanPhase;
  dayIndex: number | null;
  category: TaskCategory;
  priority: Priority;
  estimateMinutes: number | null;
  /** Relative to the arrival date: −3 = three days before; 0 = arrival day; null = no due date. */
  dueOffsetDays: number | null;
  when: TemplateCondition;
  /** Sort order inside its phase (and day). */
  order: number;
}
