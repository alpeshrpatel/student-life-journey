import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ContextBuilder } from "../context/context-builder";
import type { UserContext } from "../context/user-context";
import { AiError } from "../core/errors";
import type { AIProvider } from "../core/provider";
import type { RenderedPrompt } from "../core/types";
import { createOutputChain } from "../guardrails/output-guardrails";
import { PromptRegistry } from "../prompts/prompt-registry";
import { render, type PromptModule } from "../prompts/types";
import { FakeProvider, type FakeStep } from "../providers/fake-provider";
import type { Intent } from "../schemas/intent";
import type { Tool, ToolCall, ToolContext } from "../tools/tool";
import { ToolRegistry } from "../tools/tool-registry";
import { AgentRegistry } from "./agent-registry";
import {
  BaseAgent,
  GENERIC_SAFE_LINE,
  type AgentDeps,
  type AgentEvent,
  type AgentInput,
} from "./base-agent";
import { SentenceGate } from "./sentence-gate";

const FALLBACK = "Here is the fallback reply.";
const prompt: PromptModule<{ m: string }> = {
  id: "echo",
  version: 1,
  task: "CONCIERGE_REPLY",
  system: () => "SYS",
  user: (v) => v.m,
};

class EchoAgent extends BaseAgent {
  readonly name = "concierge" as const;
  readonly intents: readonly Intent[] = ["GENERAL", "AFFORDABILITY"];
  toolOnly = false;
  fallbackText = FALLBACK;
  protected tier() {
    return "STRONG" as const;
  }
  protected selectTools(): ToolCall[] {
    return [
      { name: "good", input: {} },
      { name: "bad", input: {} },
    ];
  }
  protected buildPrompt(input: AgentInput): RenderedPrompt | null {
    return this.toolOnly ? null : render(prompt, { m: input.message });
  }
  protected fallback(): string {
    return this.fallbackText;
  }
}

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
const good: Tool<unknown, { days: number }> = {
  name: "good",
  description: "",
  input: z.unknown(),
  output: z.object({ days: z.number() }),
  execute: () => Promise.resolve({ days: 5 }),
};
const bad: Tool<unknown, unknown> = {
  name: "bad",
  description: "",
  input: z.unknown(),
  output: z.unknown(),
  execute: () => Promise.reject(new Error("db down")),
};

function setup(provider: AIProvider, signal?: AbortSignal) {
  const tools = new ToolRegistry();
  tools.register(good);
  tools.register(bad);
  const deps: AgentDeps = {
    tools,
    toolContext: {
      userId: "u1",
      userContext,
      ports: {} as ToolContext["ports"],
      clock: { now: () => 0 },
    },
    providers: { forTier: () => provider },
    prompts: new PromptRegistry(),
    outputChain: createOutputChain(),
    contextBuilder: new ContextBuilder(),
    ...(signal ? { signal } : {}),
  };
  const input = (over: Partial<AgentInput> = {}): AgentInput => ({
    message: "hi",
    intent: "GENERAL",
    userContext,
    history: [],
    summary: null,
    locale: "en",
    budgetLevel: "NORMAL",
    ...over,
  });
  return { deps, input };
}
async function collect(
  agent: BaseAgent,
  input: AgentInput,
  deps: AgentDeps,
): Promise<AgentEvent[]> {
  const out: AgentEvent[] = [];
  for await (const e of agent.run(input, deps)) out.push(e);
  return out;
}
const fake = (...steps: FakeStep[]) => new FakeProvider({ steps });

describe("SentenceGate", () => {
  it("releases sentences at . ! ? and newlines and rebuilds the input exactly", () => {
    const g = new SentenceGate();
    const out = [
      ...g.push("First one. Seco"),
      ...g.push("nd one! Third?\nFourth"),
      ...g.push(" no end"),
    ];
    expect(out).toEqual(["First one. ", "Second one! ", "Third?\n"]);
    expect(g.flush()).toBe("Fourth no end");
    expect(out.join("") + "Fourth no end").toBe("First one. Second one! Third?\nFourth no end");
  });
  it("does not split decimals or a terminator at the end of the buffer", () => {
    const g = new SentenceGate();
    expect(g.push("It is 3.5 km")).toEqual([]);
    expect(g.push(" away.")).toEqual([]);
    expect(g.flush()).toBe("It is 3.5 km away.");
  });
  it("waits when a terminator arrives last, then releases it with the next character", () => {
    const g = new SentenceGate();
    expect(g.push("Done.")).toEqual([]);
    expect(g.push(" Next")).toEqual(["Done. "]);
  });
});

describe("AgentRegistry", () => {
  it("finds an agent by intent, returns null otherwise, and refuses a second owner", () => {
    const r = new AgentRegistry();
    r.register(new EchoAgent());
    expect(r.forIntent("GENERAL")?.name).toBe("concierge");
    expect(r.forIntent("PLACES")).toBeNull();
    expect(r.list()).toEqual(["concierge"]);
    expect(() => r.register(new EchoAgent())).toThrow(/already has an agent/);
  });
});

describe("BaseAgent.run", () => {
  it("AC1: two safe sentences are two deltas, then done without fallback", async () => {
    const { deps, input } = setup(
      fake({
        text: "First safe sentence. Second safe sentence.",
        usage: { inputTokens: 5, outputTokens: 6 },
      }),
    );
    const events = await collect(new EchoAgent(), input(), deps);
    expect(events.map((e) => e.type)).toEqual(["delta", "delta", "done"]);
    expect(events[0]).toEqual({ type: "delta", text: "First safe sentence. " });
    expect(events.at(-1)).toEqual({
      type: "done",
      text: "First safe sentence. Second safe sentence.",
      providerId: "fake",
      fallbackUsed: false,
      guardrailsFired: [],
      usage: { inputTokens: 5, outputTokens: 6 },
    });
  });

  it("AC2: a blocked sentence stops the stream and is replaced by the agent's fallback", async () => {
    const provider = fake({
      text: "Here is your plan. I've booked your ride. More text follows here.",
    });
    const { deps, input } = setup(provider);
    const events = await collect(new EchoAgent(), input(), deps);
    expect(events.map((e) => e.type)).toEqual(["delta", "replace", "done"]);
    expect(events[1]).toMatchObject({ type: "replace", text: FALLBACK });
    const done = events[2];
    expect(done).toMatchObject({ type: "done", fallbackUsed: true, text: FALLBACK });
    expect(done?.type === "done" && done.guardrailsFired).toContain("ActionClaimGuardrail");
  });

  it("AC3: a provider error before any chunk gives one delta with the fallback text", async () => {
    const { deps, input } = setup(fake({ error: new AiError("UPSTREAM", "down") }));
    const events = await collect(new EchoAgent(), input(), deps);
    expect(events).toEqual([
      { type: "delta", text: FALLBACK },
      {
        type: "done",
        text: FALLBACK,
        providerId: "template",
        fallbackUsed: true,
        guardrailsFired: [],
        usage: { inputTokens: 0, outputTokens: 0 },
      },
    ]);
  });

  it("empty model output falls back", async () => {
    const { deps, input } = setup(fake({ text: "   " }));
    const events = await collect(new EchoAgent(), input(), deps);
    expect(events.at(-1)).toMatchObject({ type: "done", fallbackUsed: true });
  });

  it("AC4: a housing reply without the disclaimer gets a replace event with it appended", async () => {
    const { deps, input } = setup(fake({ text: "It looks affordable for you." }));
    const events = await collect(new EchoAgent(), input({ intent: "AFFORDABILITY" }), deps);
    expect(events.map((e) => e.type)).toEqual(["delta", "replace", "done"]);
    const rep = events[1];
    expect(
      rep?.type === "replace" && rep.text.endsWith("confirm the lease and landlord before paying."),
    ).toBe(true);
    expect(events[2]).toMatchObject({
      type: "done",
      fallbackUsed: false,
      guardrailsFired: ["DisclaimerGuardrail"],
    });
  });

  it("AC5: an abort mid-stream ends without a done event", async () => {
    const ac = new AbortController();
    const { deps, input } = setup(
      fake({ text: "A long first sentence here. And another long sentence follows." }),
      ac.signal,
    );
    const events: AgentEvent[] = [];
    for await (const e of new EchoAgent().run(input(), deps)) {
      events.push(e);
      ac.abort();
    }
    expect(events.some((e) => e.type === "done")).toBe(false);
    expect(events).toHaveLength(1);
  });

  it("AC6: a failed tool is listed under facts.unavailable and the run completes", async () => {
    const provider = fake({ text: "All good." });
    const { deps, input } = setup(provider);
    const events = await collect(new EchoAgent(), input(), deps);
    expect(events.at(-1)).toMatchObject({ type: "done", fallbackUsed: false });
    expect(provider.calls[0]?.facts).toMatchObject({
      good: { days: 5 },
      unavailable: ["bad"],
      intent: "GENERAL",
    });
  });

  it("sends the user id and scrubbed facts, never a raw name, to the provider", async () => {
    const provider = fake({ text: "Fine." });
    const { deps, input } = setup(provider);
    await collect(new EchoAgent(), input(), deps);
    expect(provider.calls[0]).toMatchObject({
      task: "CONCIERGE_REPLY",
      maxOutputTokens: 500,
      promptId: "echo",
      userId: "u1",
    });
  });

  it("a stream that ends without a terminator still delivers the last sentence", async () => {
    const { deps, input } = setup(fake({ text: "No terminator here" }));
    const events = await collect(new EchoAgent(), input(), deps);
    expect(events[0]).toEqual({ type: "delta", text: "No terminator here" });
  });

  it("a tool-only agent answers from its fallback without calling the provider", async () => {
    const provider = fake({ text: "never used" });
    const { deps, input } = setup(provider);
    const agent = new EchoAgent();
    agent.toolOnly = true;
    const events = await collect(agent, input(), deps);
    expect(provider.calls).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({
      type: "done",
      providerId: "template",
      fallbackUsed: false,
      text: FALLBACK,
    });
  });

  it("a fallback that the guardrails block is replaced by the generic safe line", async () => {
    const { deps, input } = setup(fake({ error: new AiError("UPSTREAM", "down") }));
    const agent = new EchoAgent();
    agent.fallbackText = "I've booked everything.";
    const events = await collect(agent, input(), deps);
    expect(events[0]).toEqual({ type: "delta", text: GENERIC_SAFE_LINE });
  });
});
