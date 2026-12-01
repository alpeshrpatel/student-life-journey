import { domainMessage } from "../i18n/index.js";
import type { PlanDraft } from "../tasks/types.js";
import { addDays } from "../time/dates.js";
import type { BaselinePlanInput } from "./plan-input.js";

/** "21:00"–"23:59" or "00:00"–"05:59"; null → false. */
export function isLateArrival(arrivalTime: string | null): boolean {
  if (arrivalTime === null) return false;
  const hour = Number(arrivalTime.slice(0, 2));
  return hour >= 21 || hour < 6;
}

/** Keys of FIRST_24_HOURS templates that stay on the arrival night. Everything else moves to the next morning. */
export const LATE_ARRIVAL_TONIGHT_KEYS: readonly string[] = Object.freeze([
  "day0.reach_accommodation",
  "day0.confirm_check_in",
  "day0.tell_contact",
  "day0.food_and_water",
  "day0.charge_devices",
  "day0.save_address",
]);

const FOOD_AND_WATER = "day0.food_and_water";

/** Late arrival: only the essentials tonight; keys, phases and sortOrder never change. */
export function applyLateArrival(draft: PlanDraft, input: BaselinePlanInput): PlanDraft {
  if (!isLateArrival(input.arrivalTime)) return draft;
  const tomorrow = addDays(input.arrivalDate, 1);
  const suffix = domainMessage(input.locale, "plan.lateArrival.tomorrowSuffix");
  return {
    summary: draft.summary + domainMessage(input.locale, "plan.lateArrival.summarySuffix"),
    tasks: draft.tasks.map((task) => {
      if (task.phase !== "FIRST_24_HOURS") return task;
      if (task.templateKey === FOOD_AND_WATER) return { ...task, priority: "CRITICAL" };
      if (LATE_ARRIVAL_TONIGHT_KEYS.includes(task.templateKey)) return task;
      return { ...task, dueDate: tomorrow, reason: task.reason + suffix };
    }),
  };
}
