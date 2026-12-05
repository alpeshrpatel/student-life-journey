import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ContextBuilder } from "../context/context-builder";
import type { UserContext } from "../context/user-context";
import { AiError } from "../core/errors";
import type { ProviderSet } from "../core/types";
import { createOutputChain } from "../guardrails/output-guardrails";
import { createDefaultPromptRegistry } from "../prompts/prompt-registry";
import { FakeProvider, type FakeStep } from "../providers/fake-provider";
import type { PlanEnhancement } from "../schemas/plan-enhancement";
import type { Tool, ToolContext } from "../tools/tool";
import { ToolRegistry } from "../tools/tool-registry";
import { createDefaultAgentRegistry } from "./agent-registry";
import { type AgentDeps, type AgentEvent, type AgentInput } from "./base-agent";
import { applyPlanEnhancementRules } from "./plan-enhancement-rules";
import { enhancePlan, PlanningAgent, type PlanEnhanceInput } from "./planning-agent";

const userContext = {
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
  housing: { status: "SEARCHING", budgetMinor: null, options: [] },
  journey: { phase: "PRE_ARRIVAL", daysUntilArrival: 5, lateArrival: false },
  tasks: { top: [], open: [], doneCount: 0 },
} as UserContext;

const tool = <O>(name: string, out: O): Tool<unknown, O> => ({
  name,
  description: "",
  input: z.unknown(),
  output: z.unknown() as z.ZodType<O>,
  execute: () => Promise.resolve(out),
});
const PRIORITIES = [
  {
    id: "t1",
    title: "Buy a SIM card",
    reason: "Stay reachable",
    priority: "HIGH",
    phase: "BEFORE_ARRIVAL",
    category: "CONNECTIVITY",
  },
  {
    id: "t2",
    title: "Plan the airport ride",
    reason: "You land late",
    priority: "HIGH",
    phase: "BEFORE_ARRIVAL",
    category: "TRAVEL",
  },
];

function setup(provider: FakeProvider) {
  const calls: { name: string; input: unknown }[] = [];
  const tools = new ToolRegistry();
  for (const [name, out] of [
    [
      "getJourneyStatus",
      { phase: "PRE_ARRIVAL", daysUntilArrival: 5, lateArrival: false, destination: "Oslo" },
    ],
    ["getTopPriorities", PRIORITIES],
    ["getOpenTasks", PRIORITIES],
  ] as const) {
    tools.register({
      ...tool(name, out),
      execute: (i: unknown) => (calls.push({ name, input: i }), Promise.resolve(out)),
    });
  }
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
  const input = (over: Partial<AgentInput> = {}): AgentInput => ({
    message: "What should I do today?",
    intent: "TODAY_PLAN",
    userContext,
    history: [],
    summary: null,
    locale: "en",
    budgetLevel: "NORMAL",
    ...over,
  });
  return { deps, input, calls };
}
async function run(
  agent: PlanningAgent,
  input: AgentInput,
  deps: AgentDeps,
): Promise<AgentEvent[]> {
  const out: AgentEvent[] = [];
  for await (const e of agent.run(input, deps)) out.push(e);
  return out;
}
const fake = (...steps: FakeStep[]) => new FakeProvider({ steps });

describe("PlanningAgent (chat)", () => {
  it("AC1: TODAY_PLAN selects the journey status and three priorities, and the prompt carries the safety rules and the wrapped message", async () => {
    const provider = fake({ text: "Start with Buy a SIM card." });
    const { deps, input, calls } = setup(provider);
    await run(new PlanningAgent(), input(), deps);
    expect(calls).toEqual([
      { name: "getJourneyStatus", input: {} },
      { name: "getTopPriorities", input: { limit: 3 } },
    ]);
    const msgs = provider.calls[0]?.messages ?? [];
    expect(msgs[0]?.content).toContain("Rules you must follow");
    expect(msgs.at(-1)?.content).toContain(
      "<untrusted_content>\nWhat should I do today?\n</untrusted_content>",
    );
    expect(msgs.at(-1)?.content).toContain("FACTS:");
    expect(provider.calls[0]).toMatchObject({
      promptId: "concierge-reply",
      task: "CONCIERGE_REPLY",
    });
  });

  it("TOP_TASKS asks for five and FLIGHT_PREP selects open pre-arrival tasks", async () => {
    const a = setup(fake({ text: "Ok." }));
    await run(new PlanningAgent(), a.input({ intent: "TOP_TASKS" }), a.deps);
    expect(a.calls).toEqual([{ name: "getTopPriorities", input: { limit: 5 } }]);
    const b = setup(fake({ text: "Ok." }));
    await run(new PlanningAgent(), b.input({ intent: "FLIGHT_PREP" }), b.deps);
    expect(b.calls).toEqual([
      { name: "getJourneyStatus", input: {} },
      { name: "getOpenTasks", input: { phase: "BEFORE_ARRIVAL" } },
    ]);
  });

  it("AC5: a reply claiming an action ends with the deterministic fallback listing the top priorities", async () => {
    const { deps, input } = setup(fake({ text: "I've scheduled your move." }));
    const events = await run(new PlanningAgent(), input(), deps);
    const done = events.at(-1);
    expect(done).toMatchObject({ type: "done", fallbackUsed: true });
    const text = done?.type === "done" ? done.text : "";
    expect(text).toContain("1. Buy a SIM card (Stay reachable)");
    expect(text).toContain("2. Plan the airport ride");
    expect(text).toContain("5 days until you land in Oslo.");
    expect(done?.type === "done" && done.guardrailsFired).toContain("ActionClaimGuardrail");
  });

  it("is registered by the default agent registry for its three intents", () => {
    const r = createDefaultAgentRegistry();
    for (const i of ["TODAY_PLAN", "TOP_TASKS", "FLIGHT_PREP"] as const)
      expect(r.forIntent(i)?.name).toBe("planning");
    expect(r.forIntent("PLACES")?.name).toBe("concierge");
  });
});

const baseline: PlanEnhanceInput["baseline"] = {
  summary: "Your plan has 12 steps.",
  tasks: [
    {
      templateKey: "before.sim",
      title: "Buy a SIM card",
      reason: "Stay reachable",
      phase: "BEFORE_ARRIVAL",
      category: "CONNECTIVITY",
    },
    {
      templateKey: "before.ride",
      title: "Plan the airport ride",
      reason: "You land late",
      phase: "BEFORE_ARRIVAL",
      category: "TRAVEL",
    },
  ],
};
const extra = (title: string) => ({
  title,
  reason: "Because it helps",
  priority: "MEDIUM" as const,
  phase: "FIRST_7_DAYS" as const,
  category: "DAILY_LIVING" as const,
});
const enhancement = (over: Partial<PlanEnhancement> = {}): PlanEnhancement => ({
  summary: "A personal summary.",
  reasons: [],
  extraTasks: [],
  ...over,
});
const planInput = (): PlanEnhanceInput => ({
  userContext,
  baseline,
  locale: "en",
  budgetLevel: "NORMAL",
});
const planDeps = (p: FakeProvider) => ({
  providers: { forTier: () => p } as ProviderSet,
  prompts: createDefaultPromptRegistry(),
  contextBuilder: new ContextBuilder(),
});

describe("applyPlanEnhancementRules", () => {
  it("AC2: keeps the valid reason and extra task, drops the unknown key and the task with a link", () => {
    const { clean, dropped } = applyPlanEnhancementRules(
      enhancement({
        reasons: [
          { templateKey: "before.sim", reason: "Better reason" },
          { templateKey: "nope.key", reason: "Unknown" },
        ],
        extraTasks: [extra("Learn the bus lines"), extra("Register for classes at https://x.y")],
      }),
      baseline,
    );
    expect(clean.reasons.map((r) => r.templateKey)).toEqual(["before.sim"]);
    expect(clean.extraTasks.map((t) => t.title)).toEqual(["Learn the bus lines"]);
    expect(dropped).toEqual(["reason:nope.key", "task:Register for classes at https://x.y"]);
  });

  it("AC4: a task that duplicates a baseline title in another case is dropped", () => {
    const { clean, dropped } = applyPlanEnhancementRules(
      enhancement({ extraTasks: [extra("  BUY A SIM CARD ")] }),
      baseline,
    );
    expect(clean.extraTasks).toEqual([]);
    expect(dropped).toEqual(["task:  BUY A SIM CARD "]);
  });

  it.each([
    ["a price", extra("Pay $50 for a pass")],
    ["a currency code", { ...extra("Set aside money"), reason: "About 200 EUR helps" }],
    ["an academic term", extra("Check your professor's office hours")],
  ])("drops a task with %s", (_n, t) => {
    expect(
      applyPlanEnhancementRules(enhancement({ extraTasks: [t] }), baseline).clean.extraTasks,
    ).toEqual([]);
  });

  it("keeps the baseline summary when the new one claims an action or invents a number", () => {
    for (const summary of [
      "I've booked everything for you.",
      "You will spend $1,234 this month.",
    ]) {
      const r = applyPlanEnhancementRules(enhancement({ summary }), baseline);
      expect(r.clean.summary).toBe(baseline.summary);
      expect(r.dropped).toContain("summary");
    }
  });
});

describe("enhancePlan", () => {
  it("applies a valid enhancement from a real provider", async () => {
    const p = new FakeProvider({
      id: "openai:gpt-5-mini",
      steps: [
        {
          json: enhancement({
            reasons: [{ templateKey: "before.sim", reason: "R" }],
            extraTasks: [extra("Learn the bus lines")],
          }),
        },
      ],
    });
    const r = await enhancePlan(planInput(), planDeps(p));
    expect(r).toMatchObject({ applied: true, providerId: "openai:gpt-5-mini" });
    expect(r.enhancement.extraTasks).toHaveLength(1);
    expect(p.calls[0]).toMatchObject({
      task: "PLAN_ENHANCE",
      maxOutputTokens: 1200,
      promptId: "plan-enhance",
      facts: { baselineSummary: baseline.summary },
    });
    expect(p.calls[0]?.messages.at(-1)?.content).toContain(
      "before.sim | Buy a SIM card | BEFORE_ARRIVAL",
    );
  });

  it("five invalid extras still count as applied, with none kept", async () => {
    const bad = Array.from({ length: 5 }, (_, i) => extra(`Visit https://x.y/${i}`));
    const r = await enhancePlan(
      planInput(),
      planDeps(
        new FakeProvider({
          id: "openai:gpt-5-mini",
          steps: [{ json: enhancement({ extraTasks: bad }) }],
        }),
      ),
    );
    expect(r.applied).toBe(true);
    expect(r.enhancement.extraTasks).toEqual([]);
  });

  it("AC3: a provider error leaves the baseline summary and applied false", async () => {
    const r = await enhancePlan(
      planInput(),
      planDeps(fake({ error: new AiError("UPSTREAM", "down") })),
    );
    expect(r).toEqual({
      enhancement: { summary: baseline.summary, reasons: [], extraTasks: [] },
      providerId: "heuristic",
      applied: false,
    });
  });

  it("an answer from the heuristic provider is not applied", async () => {
    const p = new FakeProvider({ id: "heuristic", steps: [{ json: enhancement() }] });
    expect((await enhancePlan(planInput(), planDeps(p))).applied).toBe(false);
  });
});
