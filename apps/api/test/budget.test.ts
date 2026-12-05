import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleUsageRepository } from "../src/infra/db/repositories/usage-repository.js";
import { createUnitOfWork } from "../src/infra/db/unit-of-work.js";
import { D1BudgetService, utcDay } from "../src/modules/usage/budget-service.js";
import { consoleLogger } from "../src/shared/logger.js";
import { RateLimitedError } from "../src/shared/errors.js";
import { authed, signInAs } from "./helpers/auth.js";
import { aUser } from "./helpers/db.js";
import { req } from "./helpers/request.js";

const NOW = Date.UTC(2026, 11, 4, 15, 0);
const DAY = 24 * 60 * 60 * 1000;

function service(now: () => number = () => NOW, monthlyBudgetUsd = 10) {
  const repo = new DrizzleUsageRepository(createDb(env.DB));
  return { repo, budget: new D1BudgetService({ repo, clock: { now }, monthlyBudgetUsd }) };
}

const setCounter = (subject: string, period: string, key: string, value: number) =>
  env.DB.prepare("INSERT INTO usage_counter (subject, period, key, value) VALUES (?, ?, ?, ?)")
    .bind(subject, period, key, value)
    .run();

const json = { "content-type": "application/json" };
const app = (now: () => number) => buildApp(consoleLogger, { clock: { now } });

describe("usage counters and budgets (S-R1-023)", () => {
  it("AC1: the 101st task creation of the day is 429 with the limit and next midnight", async () => {
    const { cookie, userId } = await signInAs("budget-tasks@example.com");
    await setCounter(userId, utcDay(NOW), "task_creates", 100);
    const res = await req(
      app(() => NOW),
      "/api/v1/tasks",
      authed(cookie, {
        method: "POST",
        headers: json,
        body: JSON.stringify({ title: "Buy a lamp" }),
      }),
    );
    expect(res.status).toBe(429);
    const body: { error: { code: string; details: { limit: string; resetsAt: string } } } =
      await res.json();
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(body.error.details).toEqual({ limit: "100", resetsAt: "2026-12-05T00:00:00.000Z" });
  });

  it("AC2: the seventh regeneration is 429; the next UTC day it passes the limit check again", async () => {
    const { cookie, userId } = await signInAs("budget-regen@example.com");
    await setCounter(userId, utcDay(NOW), "plan_regens", 6);
    const send = (now: number) =>
      req(
        app(() => now),
        "/api/v1/plan/regenerate",
        authed(cookie, { method: "POST" }),
      );
    expect((await send(NOW)).status).toBe(429);
    // Past midnight UTC the counter is a new row; the request now reaches the plan (409: no onboarding).
    expect((await send(NOW + DAY)).status).toBe(409);
  });

  it("AC3: 20 concurrent consume calls end at exactly 20", async () => {
    const userId = await aUser(env.DB);
    const { budget } = service();
    const results = await Promise.all(
      Array.from({ length: 20 }, () => budget.consume(userId, "concierge_msgs")),
    );
    expect(Math.max(...results.map((r) => r.value))).toBe(20);
    expect(new Set(results.map((r) => r.value)).size).toBe(20);
    expect((await budget.consume(userId, "concierge_msgs", 0)).value).toBe(20);
  });

  it("the request that reaches the limit is allowed and the next is not", async () => {
    const userId = await aUser(env.DB);
    const { budget } = service();
    await setCounter(userId, utcDay(NOW), "plan_regens", 5);
    expect((await budget.consume(userId, "plan_regens")).allowed).toBe(true);
    const over = await budget.consume(userId, "plan_regens");
    expect(over).toMatchObject({ allowed: false, value: 7, limit: 6 });
    await expect(budget.enforce(userId, "plan_regens")).rejects.toBeInstanceOf(RateLimitedError);
  });

  it("a new UTC day starts a new row", async () => {
    const userId = await aUser(env.DB);
    await service(() => NOW).budget.consume(userId, "geo_calls", 60);
    const tomorrow = await service(() => NOW + DAY).budget.consume(userId, "geo_calls");
    expect(tomorrow.value).toBe(1);
  });

  it("AC4: 21,000 is ECONOMY, 30,000 is EXHAUSTED, and a spent global month blocks everyone", async () => {
    const a = await aUser(env.DB);
    const b = await aUser(env.DB);
    const c = await aUser(env.DB);
    const { budget } = service();
    expect(await budget.aiBudgetLevel(a)).toBe("NORMAL");
    await setCounter(a, utcDay(NOW), "ai_cost_micro_usd", 21_000);
    expect(await budget.aiBudgetLevel(a)).toBe("ECONOMY");
    await setCounter(b, utcDay(NOW), "ai_cost_micro_usd", 30_000);
    expect(await budget.aiBudgetLevel(b)).toBe("EXHAUSTED");
    // $10 a month = 10,000,000 micro-USD; 80% is ECONOMY, 100% is EXHAUSTED for every user.
    await setCounter("global", "2026-12", "ai_cost_micro_usd", 8_000_000);
    expect(await budget.aiBudgetLevel(c)).toBe("ECONOMY");
    await env.DB.prepare(
      "UPDATE usage_counter SET value = 10000000 WHERE subject = 'global'",
    ).run();
    expect(await budget.aiBudgetLevel(c)).toBe("EXHAUSTED");
    expect(await budget.aiBudgetLevel(a)).toBe("EXHAUSTED");
    await env.DB.prepare("DELETE FROM usage_counter WHERE subject = 'global'").run();
  });

  it("AC5: user A at the limit does not affect user B", async () => {
    const a = await aUser(env.DB);
    const b = await aUser(env.DB);
    const { budget } = service();
    await setCounter(a, utcDay(NOW), "task_creates", 100);
    expect((await budget.consume(a, "task_creates")).allowed).toBe(false);
    expect((await budget.consume(b, "task_creates")).allowed).toBe(true);
  });

  it("stageAiCost writes the user's day and the global month in one batch", async () => {
    const userId = await aUser(env.DB);
    const { budget } = service();
    const uow = createUnitOfWork(createDb(env.DB));
    budget.stageAiCost(uow, userId, 1_500);
    expect(uow.size).toBe(2);
    await uow.commit();
    const rows = await env.DB.prepare(
      "SELECT subject, period, value FROM usage_counter WHERE key = 'ai_cost_micro_usd' AND subject IN (?, 'global')",
    )
      .bind(userId)
      .all<{ subject: string; period: string; value: number }>();
    expect(rows.results.find((r) => r.subject === userId)).toMatchObject({
      period: "2026-12-04",
      value: 1_500,
    });
    expect(rows.results.find((r) => r.subject === "global")).toMatchObject({ period: "2026-12" });
    await env.DB.prepare("DELETE FROM usage_counter WHERE subject = 'global'").run();
  });

  it("the daily cleanup deletes day counters over 35 days old and keeps months", async () => {
    const userId = await aUser(env.DB);
    await setCounter(userId, "2026-10-01", "task_creates", 3);
    await setCounter(userId, utcDay(NOW), "task_creates", 3);
    await setCounter("global", "2026-09", "ai_cost_micro_usd", 5);
    const { repo } = service();
    expect(await repo.deleteDailyBefore("2026-11-01")).toBeGreaterThanOrEqual(1);
    const left = await env.DB.prepare(
      "SELECT period FROM usage_counter WHERE subject IN (?, 'global')",
    )
      .bind(userId)
      .all<{ period: string }>();
    expect(left.results.map((r) => r.period)).toEqual(
      expect.arrayContaining([utcDay(NOW), "2026-09"]),
    );
    expect(left.results.map((r) => r.period)).not.toContain("2026-10-01");
    await env.DB.prepare("DELETE FROM usage_counter WHERE subject = 'global'").run();
  });
});
