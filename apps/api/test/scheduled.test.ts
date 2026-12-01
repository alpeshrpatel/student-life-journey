import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { handleScheduled } from "../src/cron/scheduled.js";
import { aUser } from "./helpers/db.js";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function controller(cron: string): ScheduledController {
  return { cron, scheduledTime: Date.now(), noRetry: () => undefined };
}

const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;

async function insert(
  id: string,
  userId: string,
  status: string,
  opts: { availableAt?: number; processedAt?: number | null; type?: string } = {},
): Promise<void> {
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO outbox_event (id, type, payload, user_id, status, attempts, available_at, created_at, processed_at) VALUES (?, ?, '{}', ?, ?, 0, ?, ?, ?)",
  )
    .bind(
      id,
      opts.type ?? "NoSuchEvent",
      userId,
      status,
      opts.availableAt ?? now - MINUTE,
      now - MINUTE,
      opts.processedAt ?? null,
    )
    .run();
}

async function statusOf(id: string): Promise<string | null> {
  const row = await env.DB.prepare("SELECT status FROM outbox_event WHERE id = ?")
    .bind(id)
    .first<{ status: string }>();
  return row?.status ?? null;
}

describe("scheduled", () => {
  let userId: string;
  beforeEach(async () => {
    // Earlier tests may leave due rows behind; only this file's rows matter.
    await env.DB.prepare("DELETE FROM outbox_event").run();
    userId = await aUser(env.DB);
  });

  // An unknown event type is processed (claimed, then marked FAILED), which proves the cron ran the dispatcher.
  it("AC1: the minute cron processes a pending event with no request traffic", async () => {
    await insert("c-pending", userId, "PENDING");
    await handleScheduled(controller("* * * * *"), env, ctx);
    expect(await statusOf("c-pending")).toBe("FAILED");
  });

  it("AC2: a row stuck in PROCESSING for 11 minutes is released and processed", async () => {
    await insert("c-stuck", userId, "PROCESSING", { processedAt: Date.now() - 11 * MINUTE });
    await handleScheduled(controller("* * * * *"), env, ctx);
    expect(await statusOf("c-stuck")).toBe("FAILED");
  });

  it("AC4: a row in PROCESSING for 2 minutes is left alone", async () => {
    await insert("c-fresh", userId, "PROCESSING", { processedAt: Date.now() - 2 * MINUTE });
    await handleScheduled(controller("* * * * *"), env, ctx);
    expect(await statusOf("c-fresh")).toBe("PROCESSING");
  });

  it("AC3: the daily cron deletes DONE rows older than 7 days only", async () => {
    await insert("c-old", userId, "DONE", { processedAt: Date.now() - 8 * DAY });
    await insert("c-new", userId, "DONE", { processedAt: Date.now() - 1 * DAY });
    await handleScheduled(controller("0 3 * * *"), env, ctx);
    expect(await statusOf("c-old")).toBeNull();
    expect(await statusOf("c-new")).toBe("DONE");
  });

  it("an unknown cron string changes nothing and does not throw", async () => {
    await insert("c-unknown", userId, "PENDING");
    await handleScheduled(controller("5 5 5 5 5"), env, ctx);
    expect(await statusOf("c-unknown")).toBe("PENDING");
  });
});
