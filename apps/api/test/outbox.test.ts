import { env } from "cloudflare:workers";
import type { Clock } from "@slj/domain";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleOutboxRepository } from "../src/infra/db/repositories/outbox-repository.js";
import { DrizzleTaskRepository } from "../src/infra/db/repositories/task-repository.js";
import { createUnitOfWork } from "../src/infra/db/unit-of-work.js";
import { createEventBus } from "../src/modules/events/event-bus.js";
import type { DomainEvent } from "../src/modules/events/events.js";
import { createOutboxDispatcher } from "../src/modules/events/outbox-dispatcher.js";
import { aTask, aUser } from "./helpers/db.js";

const T0 = Date.parse("2030-01-01T00:00:00Z");
const MINUTE = 60_000;

function setup(start = T0) {
  let now = start;
  const clock: Clock = { now: () => now };
  const db = createDb(env.DB);
  const repo = new DrizzleOutboxRepository(db);
  let seq = 0;
  const bus = createEventBus(repo, clock, {
    next: () => `evt-${crypto.randomUUID()}-${String(seq++)}`,
  });
  const dispatcher = createOutboxDispatcher(repo, clock, () => "container");
  return {
    db,
    repo,
    bus,
    dispatcher,
    uow: () => createUnitOfWork(db),
    advance: (ms: number) => {
      now += ms;
    },
  };
}

interface Row {
  status: string;
  attempts: number;
  available_at: number;
  last_error: string | null;
}
async function rowsFor(userId: string): Promise<Row[]> {
  const res = await env.DB.prepare(
    "SELECT status, attempts, available_at, last_error FROM outbox_event WHERE user_id = ?",
  )
    .bind(userId)
    .all<Row>();
  return res.results;
}

/** Each test uses its own far-future clock window so earlier tests' due events don't interfere. */
async function clearDue(): Promise<void> {
  await env.DB.prepare("UPDATE outbox_event SET status = 'DONE' WHERE status = 'PENDING'").run();
}

async function publishOne(s: ReturnType<typeof setup>, event: DomainEvent): Promise<void> {
  const work = s.uow();
  s.bus.publish(work, event);
  await work.commit();
}

describe("outbox", () => {
  it("AC1: a failed commit writes neither the data row nor the event", async () => {
    const s = setup();
    const userId = await aUser(env.DB);
    const tasks = new DrizzleTaskRepository(s.db);
    const work = s.uow();
    tasks.insertMany(work, [aTask(userId, { templateKey: "dup" })]);
    s.bus.publish(work, { type: "OnboardingCompleted", userId });
    tasks.insertMany(work, [aTask(userId, { templateKey: "dup" })]); // violates the unique key
    expect(s.bus.published).toBe(1);
    await expect(work.commit()).rejects.toThrow();
    expect(await tasks.listByUser(userId)).toEqual([]);
    expect(await rowsFor(userId)).toEqual([]);
  });

  it("AC2: a pending event runs its handler once and is DONE", async () => {
    await clearDue();
    const s = setup();
    const userId = await aUser(env.DB);
    const seen: { event: DomainEvent; eventId: string; container: string }[] = [];
    s.dispatcher.register("OnboardingCompleted", async (event, ctx) => {
      seen.push({ event, eventId: ctx.eventId, container: ctx.container });
      await Promise.resolve();
    });
    await publishOne(s, { type: "OnboardingCompleted", userId });
    expect(await s.dispatcher.drain(5)).toBe(1);
    expect(seen).toHaveLength(1);
    expect(seen[0]?.event).toEqual({ type: "OnboardingCompleted", userId });
    expect(seen[0]?.container).toBe("container");
    expect((await rowsFor(userId))[0]?.status).toBe("DONE");
  });

  it("AC3: a throwing handler is retried with backoff, then FAILED after five attempts", async () => {
    await clearDue();
    const s = setup();
    const userId = await aUser(env.DB);
    s.dispatcher.register("OnboardingCompleted", () => Promise.reject(new Error("boom")));
    await publishOne(s, { type: "OnboardingCompleted", userId });

    await s.dispatcher.drain(5);
    let row = (await rowsFor(userId))[0];
    expect(row).toMatchObject({ status: "PENDING", attempts: 1, available_at: T0 + MINUTE });
    expect(row?.last_error).toBe("boom");

    for (const wait of [1, 5, 15, 60]) {
      s.advance(wait * MINUTE);
      expect(await s.dispatcher.drain(5)).toBe(1);
    }
    row = (await rowsFor(userId))[0];
    expect(row).toMatchObject({ status: "FAILED", attempts: 5, last_error: "boom" });
  });

  it("AC4: two concurrent drains run the handler exactly once", async () => {
    await clearDue();
    const s = setup();
    const userId = await aUser(env.DB);
    let calls = 0;
    s.dispatcher.register("TaskStatusChanged", async () => {
      calls += 1;
      await Promise.resolve();
    });
    await publishOne(s, { type: "TaskStatusChanged", userId, taskId: "t1", status: "DONE" });
    const [a, b] = await Promise.all([s.dispatcher.drain(5), s.dispatcher.drain(5)]);
    expect(calls).toBe(1);
    expect(a + b).toBe(1);
  });

  it("AC5: an event due in the future is not processed", async () => {
    await clearDue();
    const s = setup();
    const userId = await aUser(env.DB);
    let calls = 0;
    s.dispatcher.register("OnboardingCompleted", async () => {
      calls += 1;
      await Promise.resolve();
    });
    await publishOne(s, { type: "OnboardingCompleted", userId });
    const early = createOutboxDispatcher(s.repo, { now: () => T0 - MINUTE }, () => null);
    early.register("OnboardingCompleted", async () => {
      calls += 1;
      await Promise.resolve();
    });
    expect(await early.drain(5)).toBe(0);
    expect(calls).toBe(0);
    expect((await rowsFor(userId))[0]?.status).toBe("PENDING");
  });

  it("an event without handlers is marked DONE", async () => {
    await clearDue();
    const s = setup();
    const userId = await aUser(env.DB);
    await publishOne(s, { type: "RelocationChanged", userId, changed: ["arrivalDate"] });
    expect(await s.dispatcher.drain(5)).toBe(1);
    expect((await rowsFor(userId))[0]?.status).toBe("DONE");
  });

  it("an unknown event type is FAILED with 'unknown type'", async () => {
    await clearDue();
    const s = setup();
    const userId = await aUser(env.DB);
    const work = s.uow();
    s.repo.add(work, {
      id: crypto.randomUUID(),
      type: "Retired",
      payload: {},
      userId,
      availableAt: T0,
      createdAt: T0,
    });
    await work.commit();
    await s.dispatcher.drain(5);
    expect((await rowsFor(userId))[0]).toMatchObject({
      status: "FAILED",
      last_error: "unknown type",
    });
  });
});
