import { and, asc, between, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import {
  type PlanPhase,
  type Priority,
  type ReminderKey,
  REMINDER_KEYS,
  addDays,
  daysUntilArrival,
  dueReminder,
  localHour,
} from "@slj/domain";
import type { Container } from "../composition/container.js";
import { profile, relocationProfile, reminderScan, task } from "../infra/db/schema/index.js";
import { consoleLogger as logger } from "../shared/logger.js";

/** People looked at per run; with a run every 15 minutes that is 3,840 people a day. */
export const REMINDER_BATCH = 40;
export const REMINDER_EVERY_MINUTES = 15;

const isKey = (value: string): value is ReminderKey => REMINDER_KEYS.some((k) => k === value);

/**
 * Looks at people who arrive within a week or landed within ten days, and creates the one
 * reminder that is due for each (S-R2-035 decides which). In-app only: email and push register
 * as channels in their own stories. Returns how many reminders were created.
 *
 * A person is marked as checked for today's UTC date only once it is the right time of day for
 * them, so someone it is still night for is picked up by a later run.
 */
export async function runReminderScan(container: Container, nowMs: number): Promise<number> {
  const { db } = container;
  const today = new Date(nowMs).toISOString().slice(0, 10);
  // One day of slack on each side covers every time zone.
  const from = addDays(today, -11);
  const to = addDays(today, 8);

  const candidates = await db
    .select({
      userId: relocationProfile.userId,
      arrivalDate: relocationProfile.arrivalDate,
      arrivalTime: relocationProfile.arrivalTime,
      timeZone: relocationProfile.destinationTz,
      locale: profile.locale,
    })
    .from(relocationProfile)
    .leftJoin(profile, eq(profile.userId, relocationProfile.userId))
    .leftJoin(reminderScan, eq(reminderScan.userId, relocationProfile.userId))
    .where(
      and(
        between(relocationProfile.arrivalDate, from, to),
        sql`${relocationProfile.onboardingCompletedAt} is not null`,
        or(isNull(reminderScan.checkedOn), lt(reminderScan.checkedOn, today)),
      ),
    )
    .orderBy(asc(reminderScan.checkedOn), asc(relocationProfile.userId))
    .limit(REMINDER_BATCH);

  // It must be 09:00 or later where the person is going; otherwise try again on a later run.
  const ready = candidates.filter((c) => localHour(nowMs, c.timeZone) >= 9);
  if (ready.length === 0) return 0;
  const ids = ready.map((c) => c.userId);

  const [tasks, sent] = await Promise.all([
    db
      .select({
        userId: task.userId,
        phase: task.phase,
        priority: task.priority,
        status: task.status,
      })
      .from(task)
      .where(inArray(task.userId, ids)),
    container.notificationRepo.keysFor(ids),
  ]);

  let created = 0;
  const done: string[] = [];
  for (const person of ready) {
    const mine = tasks.filter((t) => t.userId === person.userId);
    const week = mine.filter((t) => t.phase === "FIRST_7_DAYS" && t.status !== "DISMISSED");
    const reminder = dueReminder({
      nowMs,
      timeZone: person.timeZone,
      arrivalDate: person.arrivalDate,
      arrivalTime: person.arrivalTime,
      openTasks: mine
        .filter((t) => t.status === "OPEN")
        .map((t): { phase: PlanPhase; priority: Priority } => ({
          phase: t.phase,
          priority: t.priority,
        })),
      firstWeek: { done: week.filter((t) => t.status === "DONE").length, total: week.length },
      alreadySent: (sent.get(person.userId) ?? []).filter(isKey),
      locale: person.locale ?? "en",
    });
    if (reminder !== null && (await container.notifications.create(person.userId, reminder))) {
      created += 1;
    }
    // A late landing today is due hours from now, so those people stay in line until the day is out.
    const waitingForLaterToday =
      reminder === null &&
      daysUntilArrival(person.arrivalDate, nowMs, person.timeZone) === 0 &&
      localHour(nowMs, person.timeZone) < 20;
    if (!waitingForLaterToday) done.push(person.userId);
  }

  // One write marks everyone who has had their turn today.
  if (done.length > 0) {
    await db
      .insert(reminderScan)
      .values(done.map((userId) => ({ userId, checkedOn: today })))
      .onConflictDoUpdate({ target: reminderScan.userId, set: { checkedOn: today } });
  }
  logger.log("info", { event: "reminders", looked: ready.length, created });
  return created;
}
