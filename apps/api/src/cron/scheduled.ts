import { type Container, buildContainer } from "../composition/container.js";
import { REMINDER_EVERY_MINUTES, runReminderScan } from "./reminders.js";
import { runRetention } from "./retention.js";
import { utcDay } from "../modules/usage/budget-service.js";
import { consoleLogger as logger } from "../shared/logger.js";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** A row in PROCESSING for longer than this belongs to a crashed invocation. */
export const STUCK_AFTER_MS = 10 * MINUTE;
export const DONE_RETENTION_MS = 7 * DAY;

export const EVERY_MINUTE = "* * * * *";
export const DAILY_AT_3 = "0 3 * * *";

/** Daily clean-up steps. Later stories append to this list (S-R1-016, S-R1-023, S-R1-041, S-R2-021). */
const dailySteps: ((c: Container) => Promise<number>)[] = [
  (c) => c.outbox.deleteDoneBefore(c.clock.now() - DONE_RETENTION_MS),
  /** Daily usage counters older than 35 days (S-R1-023). */
  (c) => c.usageRepo.deleteDailyBefore(utcDay(c.clock.now() - 35 * DAY)),
  /** Model-call log rows older than 30 days (S-R1-041). */
  (c) => c.aiCallRepo.deleteBefore(c.clock.now() - 30 * DAY),
  /** Messages, caches, audit entries, expired sessions and abandoned guests (S-R2-021). */
  async (c) => (await runRetention(c, c.clock.now())).reduce((n, r) => n + r.deleted, 0),
];

export async function runDailyMaintenance(container: Container): Promise<number> {
  let processed = 0;
  for (const step of dailySteps) processed += await step(container);
  return processed;
}

export async function handleScheduled(
  controller: ScheduledController,
  rawEnv: Env,
  ctx: ExecutionContext,
): Promise<void> {
  const started = Date.now();
  const cron = controller.cron;
  try {
    let processed: number;
    if (cron === EVERY_MINUTE) {
      const container = buildContainer(rawEnv, ctx);
      await container.outbox.releaseStuck(container.clock.now() - STUCK_AFTER_MS);
      processed = await container.dispatcher.drain(10);
      // Reminders are looked at every 15 minutes, not every minute.
      if (new Date(controller.scheduledTime).getUTCMinutes() % REMINDER_EVERY_MINUTES === 0) {
        processed += await runReminderScan(container, container.clock.now());
      }
    } else if (cron === DAILY_AT_3) {
      processed = await runDailyMaintenance(buildContainer(rawEnv, ctx));
    } else {
      logger.log("warn", { event: "cron.unknown", cron });
      return;
    }
    logger.log("info", { event: "cron", cron, processed, durationMs: Date.now() - started });
  } catch (err) {
    logger.log("error", {
      event: "cron.failed",
      cron,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}
