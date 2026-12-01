import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/infra/db/client.js";
import { countingD1 } from "../src/infra/db/counting-d1.js";
import { DrizzlePlanRepository } from "../src/infra/db/repositories/plan-repository.js";
import { DrizzleTaskRepository } from "../src/infra/db/repositories/task-repository.js";
import { changesOf, createUnitOfWork } from "../src/infra/db/unit-of-work.js";
import { aPlan, aTask, aUser } from "./helpers/db.js";

function setup() {
  const counting = countingD1(env.DB);
  const db = createDb(counting.d1);
  return {
    db,
    calls: () => counting.calls(),
    tasks: new DrizzleTaskRepository(db),
    plans: new DrizzlePlanRepository(db),
    uow: () => createUnitOfWork(db),
  };
}

describe("TaskRepository", () => {
  it("AC1: 60 tasks are inserted in one database call (12 chunked statements)", async () => {
    const { tasks, uow, calls } = setup();
    const userId = await aUser(env.DB);
    const work = uow();
    tasks.insertMany(
      work,
      Array.from({ length: 60 }, (_, i) => aTask(userId, { sortOrder: i })),
    );
    expect(work.size).toBe(12);
    const before = calls();
    await work.commit();
    expect(calls() - before).toBe(1);
    expect(await tasks.listByUser(userId)).toHaveLength(60);
  });

  it("AC2: another user cannot read or change a task", async () => {
    const { tasks, uow } = setup();
    const a = await aUser(env.DB);
    const b = await aUser(env.DB);
    const t = aTask(a);
    const insert = uow();
    tasks.insertMany(insert, [t]);
    await insert.commit();

    expect(await tasks.findById(b, t.id)).toBeNull();
    const work = uow();
    tasks.setStatus(work, b, t.id, "DONE", Date.now());
    expect(changesOf(await work.commit(), 0)).toBe(0);
    expect((await tasks.findById(a, t.id))?.status).toBe("OPEN");
  });

  it("AC3: completedAt is set on DONE and cleared on OPEN", async () => {
    const { tasks, uow } = setup();
    const userId = await aUser(env.DB);
    const t = aTask(userId);
    const insert = uow();
    tasks.insertMany(insert, [t]);
    await insert.commit();

    const done = uow();
    tasks.setStatus(done, userId, t.id, "DONE", 1_700_000_000_000);
    expect(changesOf(await done.commit(), 0)).toBe(1);
    expect((await tasks.findById(userId, t.id))?.completedAt).toBe(1_700_000_000_000);

    const reopen = uow();
    tasks.setStatus(reopen, userId, t.id, "OPEN", 1_700_000_100_000);
    await reopen.commit();
    const reopened = await tasks.findById(userId, t.id);
    expect(reopened?.completedAt).toBeNull();
    expect(reopened?.updatedAt).toBe(1_700_000_100_000);
  });

  it("AC4: a duplicate (userId, templateKey) rejects the whole batch", async () => {
    const { tasks, uow } = setup();
    const userId = await aUser(env.DB);
    const work = uow();
    tasks.insertMany(work, [
      aTask(userId, { templateKey: "day0.sim" }),
      aTask(userId, { templateKey: "day0.sim" }),
    ]);
    await expect(work.commit()).rejects.toThrow();
    expect(await tasks.listByUser(userId)).toEqual([]);
  });

  it("allows many USER tasks with a null templateKey", async () => {
    const { tasks, uow } = setup();
    const userId = await aUser(env.DB);
    const work = uow();
    tasks.insertMany(work, [
      aTask(userId, { source: "USER", templateKey: null }),
      aTask(userId, { source: "USER", templateKey: null }),
    ]);
    await work.commit();
    expect(await tasks.listByUser(userId)).toHaveLength(2);
  });

  it("AC5: deleteUserTask leaves a BASELINE task alone and deletes a USER task", async () => {
    const { tasks, uow } = setup();
    const userId = await aUser(env.DB);
    const baseline = aTask(userId);
    const own = aTask(userId, { source: "USER", templateKey: null });
    const insert = uow();
    tasks.insertMany(insert, [baseline, own]);
    await insert.commit();

    const work = uow();
    tasks.deleteUserTask(work, userId, baseline.id);
    tasks.deleteUserTask(work, userId, own.id);
    const results = await work.commit();
    expect(changesOf(results, 0)).toBe(0);
    expect(changesOf(results, 1)).toBe(1);
    expect(await tasks.findById(userId, baseline.id)).not.toBeNull();
    expect(await tasks.findById(userId, own.id)).toBeNull();
  });

  it("listByUser filters by status and orders by sortOrder", async () => {
    const { tasks, uow } = setup();
    const userId = await aUser(env.DB);
    const work = uow();
    tasks.insertMany(work, [
      aTask(userId, { title: "c", sortOrder: 3 }),
      aTask(userId, { title: "a", sortOrder: 1 }),
      aTask(userId, { title: "x", sortOrder: 0, status: "DISMISSED" }),
      aTask(userId, { title: "b", sortOrder: 2 }),
    ]);
    await work.commit();
    const open = await tasks.listByUser(userId, { status: "OPEN" });
    expect(open.map((t) => t.title)).toEqual(["a", "b", "c"]);
    expect((await tasks.listByUser(userId)).map((t) => t.title)).toEqual(["x", "a", "b", "c"]);
  });

  it("update and dismissMany only touch the owner's rows", async () => {
    const { tasks, uow } = setup();
    const userId = await aUser(env.DB);
    const [t1, t2] = [aTask(userId), aTask(userId)];
    const insert = uow();
    tasks.insertMany(insert, [t1, t2]);
    await insert.commit();

    const work = uow();
    tasks.update(work, userId, t1.id, { title: "Renamed", dueDate: "2026-12-05" }, Date.now());
    tasks.dismissMany(work, userId, [t2.id], Date.now());
    await work.commit();
    expect((await tasks.findById(userId, t1.id))?.title).toBe("Renamed");
    expect((await tasks.findById(userId, t2.id))?.status).toBe("DISMISSED");
  });

  it("rejects an out-of-range day_index (CHECK constraint)", async () => {
    const { tasks, uow } = setup();
    const userId = await aUser(env.DB);
    const work = uow();
    tasks.insertMany(work, [aTask(userId, { phase: "FIRST_7_DAYS", dayIndex: 9 })]);
    await expect(work.commit()).rejects.toThrow();
  });
});

describe("PlanRepository", () => {
  it("latest returns the highest version, null for a new user", async () => {
    const { plans, uow } = setup();
    const userId = await aUser(env.DB);
    expect(await plans.latest(userId)).toBeNull();
    const work = uow();
    plans.insert(work, aPlan(userId, { version: 1 }));
    plans.insert(work, aPlan(userId, { version: 2, trigger: "manual" }));
    await work.commit();
    expect(await plans.latest(userId)).toMatchObject({ version: 2, trigger: "manual" });
  });

  it("pruneOld keeps the newest N versions", async () => {
    const { plans, uow } = setup();
    const userId = await aUser(env.DB);
    const other = await aUser(env.DB);
    const insert = uow();
    for (const version of [1, 2, 3, 4, 5]) plans.insert(insert, aPlan(userId, { version }));
    plans.insert(insert, aPlan(other, { version: 1 }));
    await insert.commit();

    const prune = uow();
    plans.pruneOld(prune, userId, 2);
    expect(changesOf(await prune.commit(), 0)).toBe(3);
    const left = await env.DB.prepare("SELECT version FROM plan WHERE user_id = ? ORDER BY version")
      .bind(userId)
      .all<{ version: number }>();
    expect(left.results.map((r) => r.version)).toEqual([4, 5]);
    expect(await plans.latest(other)).not.toBeNull();
  });
});
