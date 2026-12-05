import { describe, expect, it } from "vitest";
import { AiError } from "../core/errors";
import type { TextRequest } from "../core/provider";
import type { BudgetLevel, BudgetPort } from "../core/types";
import { FakeProvider } from "../providers/fake-provider";
import { withBudget } from "./budget";

const req: TextRequest = {
  task: "CONCIERGE_REPLY",
  messages: [{ role: "user", content: "hi" }],
  facts: {},
  maxOutputTokens: 10,
  promptId: "t",
  promptVersion: 1,
  userId: "u1",
};
const USAGE = { inputTokens: 1500, outputTokens: 300 };
function port(level: BudgetLevel) {
  const costs: { userId: string | undefined; microUsd: number }[] = [];
  const p: BudgetPort = {
    level: () => level,
    addCost: (userId, microUsd) => void costs.push({ userId, microUsd }),
  };
  return { p, costs };
}
const priced = (steps: ConstructorParameters<typeof FakeProvider>[0]) =>
  new FakeProvider({ id: "openai:gpt-5-mini", ...steps });

describe("withBudget", () => {
  it("AC1: charges 975 micro-USD for 1,500 in and 300 out on gpt-5-mini", async () => {
    const { p, costs } = port("NORMAL");
    const fake = priced({ steps: [{ text: "hi", usage: USAGE }] });
    await withBudget(fake, p).generateText(req);
    expect(costs).toEqual([{ userId: "u1", microUsd: 975 }]);
  });

  it("charges structured calls too and still serves in ECONOMY", async () => {
    const { p, costs } = port("ECONOMY");
    const fake = priced({ steps: [{ json: { a: 1 }, usage: USAGE }] });
    const { z } = await import("zod");
    await withBudget(fake, p).generateStructured({
      ...req,
      schema: z.object({ a: z.number() }),
      schemaName: "A",
    });
    expect(costs).toEqual([{ userId: "u1", microUsd: 975 }]);
  });

  it("AC2: EXHAUSTED throws BUDGET_EXCEEDED and never calls the inner provider", async () => {
    const { p, costs } = port("EXHAUSTED");
    const fake = priced({});
    const wrapped = withBudget(fake, p);
    await expect(wrapped.generateText(req)).rejects.toMatchObject({
      kind: "BUDGET_EXCEEDED",
      providerId: "openai:gpt-5-mini",
    });
    await expect(
      (async () => {
        for await (const _ of wrapped.streamText(req)) void _;
      })(),
    ).rejects.toMatchObject({ kind: "BUDGET_EXCEEDED" });
    expect(fake.calls).toHaveLength(0);
    expect(costs).toEqual([]);
  });

  it("AC3: an inner failure adds no cost", async () => {
    const { p, costs } = port("NORMAL");
    const fake = priced({ steps: [{ error: new AiError("UPSTREAM", "x") }] });
    await expect(withBudget(fake, p).generateText(req)).rejects.toMatchObject({ kind: "UPSTREAM" });
    expect(costs).toEqual([]);
  });

  it("AC5: a completed stream is charged once, when the done chunk arrives", async () => {
    const { p, costs } = port("NORMAL");
    const fake = priced({ steps: [{ text: "x".repeat(30), usage: USAGE }] });
    const seen: number[] = [];
    for await (const c of withBudget(fake, p).streamText(req))
      seen.push(c.type === "done" ? costs.length : -1);
    expect(costs).toEqual([{ userId: "u1", microUsd: 975 }]);
    expect(seen.at(-1)).toBe(1);
    expect(seen.slice(0, -1).every((n) => n === -1)).toBe(true);
  });

  it("a stream that fails midway adds no cost; an unknown provider id costs 0", async () => {
    const a = port("NORMAL");
    await expect(
      (async () => {
        for await (const _ of withBudget(
          priced({ steps: [{ error: new AiError("UPSTREAM", "x") }] }),
          a.p,
        ).streamText(req))
          void _;
      })(),
    ).rejects.toBeDefined();
    expect(a.costs).toEqual([]);
    const b = port("NORMAL");
    await withBudget(new FakeProvider({ steps: [{ text: "hi", usage: USAGE }] }), b.p).generateText(
      req,
    );
    expect(b.costs).toEqual([{ userId: "u1", microUsd: 0 }]);
  });

  it("passes id and capabilities through", () => {
    const fake = priced({});
    const w = withBudget(fake, port("NORMAL").p);
    expect(w.id).toBe(fake.id);
    expect(w.capabilities).toEqual(fake.capabilities);
  });
});
