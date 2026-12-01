import { domainMessage } from "../i18n/index.js";
import type { PlanDraft } from "../tasks/types.js";
import { addDays } from "../time/dates.js";
import type { BaselinePlanInput } from "./baseline-plan-input.js";

/** "21:00"–"23:59" or "00:00"–"05:59"; null means not late. */
export function isLateArrival(arrivalTime: string | null): boolean {
  if (arrivalTime === null) return false;
  const hour = Number(arrivalTime.slice(0, 2));
  if (!Number.isInteger(hour)) return false;
  return hour >= 21 || hour <= 5;
}

/** Keys of FIRST_24_HOURS templates that stay on the arrival night. Everything else moves to the next morning. */
export const LATE_ARRIVAL_TONIGHT_KEYS: readonly string[] = [
  "day0.reach_accommodation",
  "day0.confirm_check_in",
  "day0.tell_family_arrived",
  "day0.food_and_water",
  "day0.charge_devices",
  "day0.save_address_offline",
];

const FOOD_AND_WATER_KEY = "day0.food_and_water";

export function applyLateArrival(draft: PlanDraft, input: BaselinePlanInput): PlanDraft {
  if (!isLateArrival(input.arrivalTime)) return draft;
  const tomorrow = addDays(input.arrivalDate, 1);
  const suffix = domainMessage(input.locale, "plan.lateArrival.tomorrowSuffix");
  return {
    summary: draft.summary + domainMessage(input.locale, "plan.lateArrival.summarySuffix"),
    tasks: draft.tasks.map((task) => {
      if (task.phase !== "FIRST_24_HOURS") return task;
      const tonight = LATE_ARRIVAL_TONIGHT_KEYS.includes(task.templateKey);
      const next = tonight ? task : { ...task, dueDate: tomorrow, reason: task.reason + suffix };
      return task.templateKey === FOOD_AND_WATER_KEY ? { ...next, priority: "CRITICAL" } : next;
    }),
  };
}
