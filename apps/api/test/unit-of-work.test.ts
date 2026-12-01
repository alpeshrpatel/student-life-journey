import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "../src/infra/db/client.js";
import { countingD1 } from "../src/infra/db/counting-d1.js";
import { changesOf, createUnitOfWork } from "../src/infra/db/unit-of-work.js";

/** A probe table defined only for these tests (created in beforeAll). */
const probe = sqliteTable("uow_probe", {
  id: integer("id").primaryKey(),
  tag: text("tag").notNull(),
});

function counted() {
  const counting = countingD1(env.DB);
  return { db: createDb(counting.d1), calls: () => counting.calls() };
}

const count = async (tag: string) =>
  (
    await env.DB.prepare("SELECT count(*) AS n FROM uow_probe WHERE tag = ?")
      .bind(tag)
      .first<{ n: number }>()
  )?.n ?? -1;

describe("UnitOfWork", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS uow_probe (id INTEGER PRIMARY KEY, tag TEXT NOT NULL)",
    ).run();
  });

  it("AC1: three inserts in one database call", async () => {
    const { db, calls } = counted();
    const uow = createUnitOfWork(db);
    for (const id of [101, 102, 103]) uow.add(db.insert(probe).values({ id: id, tag: "ac1" }));
    expect(uow.size).toBe(3);
    const before = calls();
    const results = await uow.commit();
    expect(calls() - before).toBe(1);
    expect(results).toHaveLength(3);
    expect(await count("ac1")).toBe(3);
  });

  it("AC2: a failing statement rolls back the whole batch", async () => {
    const { db } = counted();
    await env.DB.prepare("INSERT INTO uow_probe (id, tag) VALUES (200, 'seed')").run();
    const uow = createUnitOfWork(db);
    uow.add(db.insert(probe).values({ id: 201, tag: "ac2" }));
    uow.add(db.insert(probe).values({ id: 200, tag: "ac2" }));
    uow.add(db.insert(probe).values({ id: 202, tag: "ac2" }));
    await expect(uow.commit()).rejects.toThrow();
    expect(await count("ac2")).toBe(0);
  });

  it("AC3: a second commit throws", async () => {
    const { db } = counted();
    const uow = createUnitOfWork(db);
    uow.add(db.insert(probe).values({ id: 301, tag: "ac3" }));
    await uow.commit();
    await expect(uow.commit()).rejects.toThrow("already committed");
  });

  it("AC5: an update that matches nothing changes 0 rows", async () => {
    const { db } = counted();
    const uow = createUnitOfWork(db);
    uow.add(db.update(probe).set({ tag: "x" }).where(eq(probe.id, -1)));
    uow.add(db.insert(probe).values({ id: 501, tag: "ac5" }));
    const results = await uow.commit();
    expect(changesOf(results, 0)).toBe(0);
    expect(changesOf(results, 1)).toBe(1);
  });

  it("empty commit makes no database call", async () => {
    const { db, calls } = counted();
    const uow = createUnitOfWork(db);
    await expect(uow.commit()).resolves.toEqual([]);
    expect(calls()).toBe(0);
  });

  it("50 statements in one batch", async () => {
    const { db, calls } = counted();
    const uow = createUnitOfWork(db);
    for (let i = 0; i < 50; i++) uow.add(db.insert(probe).values({ id: 1000 + i, tag: "fifty" }));
    await uow.commit();
    expect(calls()).toBe(1);
    expect(await count("fifty")).toBe(50);
  });
});
