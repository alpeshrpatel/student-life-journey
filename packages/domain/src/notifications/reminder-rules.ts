import { domainMessage } from "../i18n/index.js";
import type { IsoDate } from "../relocation/types.js";
import type { PlanPhase, Priority } from "../tasks/types.js";
import { daysUntilArrival, localHour } from "../time/dates.js";

export const REMINDER_KEYS = [
  "arrival_7d",
  "arrival_2d",
  "arrival_day",
  "day_3",
  "week_1",
] as const;
export type ReminderKey = (typeof REMINDER_KEYS)[number];

export interface ReminderInput {
  nowMs: number;
  /** The destination's IANA time zone; null means UTC. */
  timeZone: string | null;
  arrivalDate: IsoDate;
  /** HH:mm, or null when the person did not say. */
  arrivalTime: string | null;
  openTasks: readonly { phase: PlanPhase; priority: Priority }[];
  firstWeek: { done: number; total: number };
  alreadySent: readonly ReminderKey[];
  locale: string;
}

export interface DueReminder {
  key: ReminderKey;
  title: string;
  body: string;
  /** An app path chosen here, never user input. */
  actionUrl: string;
}

const FIRST_HOUR = 9;
const LAST_HOUR = 20;

/** Quiet hours are 21:00 to 07:59 local time; 08:00 to 20:59 is the sending window. */
export function insideSendingWindow(nowMs: number, timeZone: string | null): boolean {
  const hour = localHour(nowMs, timeZone);
  return hour >= 8 && hour <= LAST_HOUR;
}

const ACTION: Record<ReminderKey, string> = {
  arrival_7d: "/dashboard",
  arrival_2d: "/plan?phase=before",
  arrival_day: "/plan?phase=day",
  day_3: "/plan?phase=week",
  week_1: "/dashboard",
};

function build(key: ReminderKey, locale: string): DueReminder {
  return {
    key,
    title: domainMessage(locale, `reminder.${key}.title`),
    body: domainMessage(locale, `reminder.${key}.body`),
    actionUrl: ACTION[key],
  };
}

/** The hour a late arrival's reminder becomes due: two hours before landing, inside the window. */
function arrivalDayHour(arrivalTime: string | null): number {
  const hour = arrivalTime === null ? 0 : Number(arrivalTime.slice(0, 2));
  return Math.min(LAST_HOUR, Math.max(FIRST_HOUR, hour - 2));
}

/**
 * The one reminder to send now, or null. At most one per call (the cap is one a day). The text
 * never names the city, an amount or a task, so a lock screen reveals nothing. Pure: no clock.
 */
export function dueReminder(input: ReminderInput): DueReminder | null {
  const { nowMs, timeZone, alreadySent } = input;
  if (!insideSendingWindow(nowMs, timeZone)) return null;
  const hour = localHour(nowMs, timeZone);
  const d = daysUntilArrival(input.arrivalDate, nowMs, timeZone);
  const open = (key: ReminderKey): boolean => !alreadySent.includes(key);
  const after9 = hour >= FIRST_HOUR;

  if (open("arrival_day") && d === 0 && hour >= arrivalDayHour(input.arrivalTime)) {
    return build("arrival_day", input.locale);
  }
  if (open("arrival_2d") && (d === 2 || d === 1) && after9)
    return build("arrival_2d", input.locale);
  if (
    open("arrival_7d") &&
    d >= 3 &&
    d <= 7 &&
    after9 &&
    input.openTasks.some(
      (task) =>
        task.phase === "BEFORE_ARRIVAL" &&
        (task.priority === "CRITICAL" || task.priority === "HIGH"),
    )
  ) {
    return build("arrival_7d", input.locale);
  }
  if (
    open("day_3") &&
    (d === -3 || d === -4) &&
    after9 &&
    input.firstWeek.total > 0 &&
    input.firstWeek.done * 2 < input.firstWeek.total
  ) {
    return build("day_3", input.locale);
  }
  if (open("week_1") && d <= -7 && d >= -10 && after9) return build("week_1", input.locale);
  return null;
}
