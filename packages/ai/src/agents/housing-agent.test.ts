import { evaluateHousing, type HousingInputs } from "@slj/domain";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ContextBuilder } from "../context/context-builder";
import type { UserContext } from "../context/user-context";
import { AiError } from "../core/errors";
import type { ProviderSet } from "../core/types";
import { createOutputChain } from "../guardrails/output-guardrails";
import { HOUSING_DISCLAIMER } from "../guardrails/patterns";
import { createDefaultPromptRegistry } from "../prompts/prompt-registry";
import { FakeProvider, type FakeStep } from "../providers/fake-provider";
import type { Tool, ToolContext } from "../tools/tool";
import { ToolRegistry } from "../tools/tool-registry";
import { createDefaultAgentRegistry } from "./agent-registry";
import type { AgentDeps, AgentEvent, AgentInput } from "./base-agent";
import { explainHousing, HousingAgent, type ExplainInput } from "./housing-agent";

const baseCtx = {
  userId: "u1",
  locale: "en",
  currency: "USD",
  relocation: {
    origin: "A",
    destination: "Oslo",
    destinationCountryCode: "NO",
    destinationTimeZone: null,
    arrivalDate: "2026-12-20",
    arrivalTime: null,
    monthlyBudgetMinor: null,
    transportPrefs: [],
  },
  housing: { status: "SEARCHING", budgetMinor: 100_000, options: [] },
  journey: { phase: "PRE_ARRIVAL", daysUntilArrival: 5, lateArrival: false },
  tasks: { top: [], open: [], doneCount: 0 },
} as UserContext;

const INPUTS: HousingInputs = {
  currency: "USD",
  rent: 90_000,
  utilities: 10_000,
  internet: 5_000,
  transportation: 0,
  laundry: 0,
  recurringFees: 0,
  deposit: 90_000,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};
const evaluation = (
  riskKeys: Parameters<typeof evaluateHousing>[0]["riskKeys"] = [],
  rough = false,
) =>
  evaluateHousing({
    inputs: INPUTS,
    housingBudgetMinor: 100_000,
    monthlyBudgetMinor: null,
    riskKeys,
    rough,
  });
const optionTool = (options: unknown[]): Tool<unknown, unknown> => ({
  name: "getHousingOptions",
  description: "",
  input: z.unknown(),
  output: z.unknown(),
  execute: () => Promise.resolve(options),
});

function setup(
  provider: FakeProvider,
  opts: { options?: unknown[]; rough?: unknown; saved?: number } = {},
) {
  const calls: { name: string; input: unknown }[] = [];
  const tools = new ToolRegistry();
  tools.register({
    ...optionTool(opts.options ?? []),
    execute: (i: unknown) => (
      calls.push({ name: "getHousingOptions", input: i }),
      Promise.resolve(opts.options ?? [])
    ),
  });
  tools.register({
    name: "estimateFromRent",
    description: "",
    input: z.unknown(),
    output: z.unknown(),
    execute: (i: unknown) => (
      calls.push({ name: "estimateFromRent", input: i }),
      Promise.resolve(opts.rough)
    ),
  });
  const userContext = {
    ...baseCtx,
    housing: {
      ...baseCtx.housing,
      options: Array.from({ length: opts.saved ?? 0 }, () => ({
        label: "x",
        monthlyTotalMinor: 1,
        moveInTotalMinor: 1,
        verdict: "OVER",
        riskCount: 0,
      })),
    },
  } as UserContext;
  const deps: AgentDeps = {
    tools,
    toolContext: {
      userId: "u1",
      userContext,
      ports: {} as ToolContext["ports"],
      clock: { now: () => 0 },
    },
    providers: { forTier: () => provider },
    prompts: createDefaultPromptRegistry(),
    outputChain: createOutputChain(),
    contextBuilder: new ContextBuilder(),
  };
  const input = (message: string): AgentInput => ({
    message,
    intent: "AFFORDABILITY",
    userContext,
    history: [],
    summary: null,
    locale: "en",
    budgetLevel: "NORMAL",
  });
  return { deps, input, calls };
}
async function run(input: AgentInput, deps: AgentDeps): Promise<AgentEvent[]> {
  const out: AgentEvent[] = [];
  for await (const e of new HousingAgent().run(input, deps)) out.push(e);
  return out;
}
const fake = (...steps: FakeStep[]) => new FakeProvider({ steps });
const doneText = (events: AgentEvent[]): string => {
  const d = events.at(-1);
  return d?.type === "done" ? d.text : "";
};

describe("HousingAgent (chat)", () => {
  it("AC3: a rent with no saved option adds estimateFromRent in minor units and the fallback says Rough estimate", async () => {
    const rough = {
      ...evaluation([], true),
      assumptions: ["assumed: utilities 10% of rent", "assumed: deposit is one month of rent"],
    };
    const { deps, input, calls } = setup(fake({ error: new AiError("UPSTREAM", "down") }), {
      rough,
    });
    const events = await run(input("can I afford rent of 1100?"), deps);
    expect(calls).toEqual([
      { name: "getHousingOptions", input: {} },
      { name: "estimateFromRent", input: { rentMinor: 110000 } },
    ]);
    const text = doneText(events);
    expect(text).toContain("Rough estimate for rent of $900.00");
    expect(text).toContain("assuming utilities 10% of rent; deposit is one month of rent");
    expect(text.endsWith(HOUSING_DISCLAIMER)).toBe(true);
  });

  it("does not estimate when an option is saved or when the message has no or several amounts", async () => {
    for (const [msg, saved] of [
      ["can I afford rent of 1100?", 1],
      ["can I afford it?", 0],
      ["is 900 or 1100 better", 0],
    ] as const) {
      const { deps, input, calls } = setup(fake({ text: "ok." }), { saved });
      await run(input(msg), deps);
      expect(calls.map((c) => c.name)).toEqual(["getHousingOptions"]);
    }
  });

  it("fallback lists at most three saved options with verdict words", async () => {
    const options = ["A", "B", "C", "D"].map((label, i) => ({
      label,
      monthlyTotalMinor: 90_000 + i * 1000,
      moveInTotalMinor: 100_000,
      verdict: ["COMPATIBLE", "TIGHT", "OVER", "UNKNOWN"][i],
      riskCount: 0,
    }));
    const { deps, input } = setup(fake({ error: new AiError("UPSTREAM", "down") }), {
      options,
      saved: 4,
    });
    const text = doneText(await run(input("can I afford these?"), deps));
    expect(text).toContain("A: $900.00 a month, within your housing budget.");
    expect(text).toContain("B: $910.00 a month, slightly over your housing budget.");
    expect(text).toContain("C: $920.00 a month, over your housing budget.");
    expect(text).not.toContain("D:");
    expect(text).toContain("Open Housing to compare them.");
  });

  it("with neither options nor an amount it asks for a place", async () => {
    const { deps, input } = setup(fake({ error: new AiError("UPSTREAM", "down") }));
    expect(doneText(await run(input("can I afford it?"), deps))).toContain(
      "Add a place in Housing",
    );
  });

  it("AC4: a reply claiming a listing is verified and available is replaced by the fallback", async () => {
    const { deps, input } = setup(fake({ text: "This listing is verified and available now." }));
    const events = await run(input("can I afford it?"), deps);
    expect(events.map((e) => e.type)).toEqual(["delta", "done"]);
    expect(events.at(-1)).toMatchObject({ type: "done", fallbackUsed: true });
    expect(doneText(events)).not.toContain("verified");
  });

  it("is registered for AFFORDABILITY", () => {
    expect(createDefaultAgentRegistry().forIntent("AFFORDABILITY")?.name).toBe("housing");
  });
});

const explainInput = (over: Partial<ExplainInput> = {}): ExplainInput => ({
  evaluation: evaluation(),
  housingBudgetMinor: 100_000,
  locale: "en",
  budgetLevel: "NORMAL",
  userId: "u1",
  ...over,
});
const depsFor = (p: FakeProvider) => ({
  providers: { forTier: () => p } as ProviderSet,
  prompts: createDefaultPromptRegistry(),
});

describe("explainHousing", () => {
  it("AC1: a valid explanation using only the evaluation's numbers is source ai and ends with the disclaimer", async () => {
    const p = new FakeProvider({
      id: "openai:gpt-5-mini",
      steps: [
        {
          json: {
            explanation: "It costs $1,050.00 a month, 105% of your budget.",
            tips: ["Ask what the deposit covers."],
          },
        },
      ],
    });
    const r = await explainHousing(explainInput(), depsFor(p));
    expect(r.source).toBe("ai");
    expect(r.text.endsWith(HOUSING_DISCLAIMER)).toBe(true);
    expect(r.tips).toEqual(["Ask what the deposit covers."]);
    expect(r.providerId).toBe("openai:gpt-5-mini");
    expect(p.calls[0]).toMatchObject({
      task: "HOUSING_EXPLAIN",
      maxOutputTokens: 300,
      promptId: "housing-explain",
    });
    const sent = p.calls[0]?.messages.map((m) => m.content).join("\n") ?? "";
    expect(sent).toContain("FACTS:");
    expect(sent).not.toContain("<untrusted_content>\n");
  });

  it("AC2: an invented amount gives the template", async () => {
    const p = new FakeProvider({
      id: "openai:gpt-5-mini",
      steps: [{ json: { explanation: "It costs $999 a month.", tips: [] } }],
    });
    const r = await explainHousing(explainInput(), depsFor(p));
    expect(r.source).toBe("template");
    expect(r.text).toContain("$1,050.00");
  });

  it("a blocked tip, a provider error and the heuristic's own answer all give the template", async () => {
    const tipBlocked = new FakeProvider({
      id: "openai:gpt-5-mini",
      steps: [{ json: { explanation: "Fine.", tips: ["I'll call the landlord for you."] } }],
    });
    expect((await explainHousing(explainInput(), depsFor(tipBlocked))).source).toBe("template");
    expect(
      (await explainHousing(explainInput(), depsFor(fake({ error: new AiError("TIMEOUT", "t") }))))
        .source,
    ).toBe("template");
    const heur = new FakeProvider({
      id: "heuristic",
      steps: [{ json: { explanation: "Fine.", tips: [] } }],
    });
    expect((await explainHousing(explainInput(), depsFor(heur))).source).toBe("template");
  });

  it("AC5: an exhausted budget returns the template and calls no provider", async () => {
    const p = fake({ json: { explanation: "x", tips: [] } });
    const r = await explainHousing(explainInput({ budgetLevel: "EXHAUSTED" }), depsFor(p));
    expect(r.source).toBe("template");
    expect(p.calls).toHaveLength(0);
  });

  it("template: risk keys add the verify tip; an unknown budget asks for one", async () => {
    const p = fake({ error: new AiError("UPSTREAM", "x") });
    const risky = await explainHousing(
      explainInput({ evaluation: evaluation(["UNTRACEABLE_PAYMENT"]) }),
      depsFor(p),
    );
    expect(risky.tips).toContain("Verify the landlord and lease before any payment.");
    const unknown = evaluateHousing({
      inputs: INPUTS,
      housingBudgetMinor: null,
      monthlyBudgetMinor: null,
      riskKeys: [],
    });
    const r = await explainHousing(
      explainInput({ evaluation: unknown, housingBudgetMinor: null }),
      depsFor(fake({ error: new AiError("UPSTREAM", "x") })),
    );
    expect(r.text).toContain("Add a housing budget in Settings");
  });
});
