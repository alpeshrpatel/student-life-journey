import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { RequestBudgetPort } from "../src/infra/ai/budget-port.js";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleUsageRepository } from "../src/infra/db/repositories/usage-repository.js";
import { createUnitOfWork } from "../src/infra/db/unit-of-work.js";
import { D1BudgetService, utcDay } from "../src/modules/usage/budget-service.js";
import { aUser } from "./helpers/db.js";

const NOW = Date.UTC(2026, 11, 4, 15, 0);
const repo = () => new DrizzleUsageRepository(createDb(env.DB));
const budget = () =>
  new D1BudgetService({ repo: repo(), clock: { now: () => NOW }, monthlyBudgetUsd: 10 });
const value = async (subject: string, period: string): Promise<number> =>
  (
    await env.DB.prepare(
      "SELECT value FROM usage_counter WHERE subject = ? AND period = ? AND key = 'ai_cost_micro_usd'",
    )
      .bind(subject, period)
      .first<{ value: number }>()
  )?.value ?? 0;

describe("RequestBudgetPort (S-R1-040)", () => {
  it("reports the level it was given, whoever asks", () => {
    expect(new RequestBudgetPort("ECONOMY", "u").level()).toBe("ECONOMY");
  });

  it("AC4: two calls and one flush raise the user's day and the global month by the sum, in one batch", async () => {
    const userId = await aUser(env.DB);
    const globalBefore = await value("global", "2026-12");
    const port = new RequestBudgetPort("NORMAL", userId);
    port.addCost(userId, 975);
    port.addCost(userId, 25);
    expect(port.totalMicroUsd).toBe(1_000);
    const uow = createUnitOfWork(createDb(env.DB));
    port.flush(uow, budget());
    expect(uow.size).toBe(2);
    await uow.commit();
    expect(await value(userId, utcDay(NOW))).toBe(1_000);
    expect((await value("global", "2026-12")) - globalBefore).toBe(1_000);
    expect(port.totalMicroUsd).toBe(0);
  });

  it("flush with zero cost, or with no user, adds no statement", () => {
    const uow = createUnitOfWork(createDb(env.DB));
    new RequestBudgetPort("NORMAL", "u").flush(uow, budget());
    const noUser = new RequestBudgetPort("NORMAL", undefined);
    noUser.addCost(undefined, 500);
    noUser.flush(uow, budget());
    expect(uow.size).toBe(0);
  });
});
