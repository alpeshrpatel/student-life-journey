import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ContextBuilder } from "../context/context-builder";
import type { UserContext } from "../context/user-context";
import { AiError } from "../core/errors";
import type { ProviderSet } from "../core/types";
import { createOutputChain } from "../guardrails/output-guardrails";
import { IntentSchema, type Intent } from "../schemas/intent";
import { createDefaultPromptRegistry } from "../prompts/prompt-registry";
import { FakeProvider, type FakeStep } from "../providers/fake-provider";
import { placeCategoryFromMessage, placesReply, suggestedQuestions } from "../reply-templates";
import type { Tool, ToolContext } from "../tools/tool";
import { ToolRegistry } from "../tools/tool-registry";
import { createDefaultAgentRegistry } from "./agent-registry";
import type { AgentDeps, AgentEvent, AgentInput } from "./base-agent";
import { ConciergeAgent, summariseConversation } from "./concierge-agent";

const ctx = {
  userId: "u1",
  locale: "en",
  currency: "USD",
  relocation: {
    origin: "Pune",
    destination: "Oslo",
    destinationCountryCode: "NO",
    destinationTimeZone: null,
    arrivalDate: "2026-12-20",
    arrivalTime: null,
    monthlyBudgetMinor: null,
    transportPrefs: ["BIKE"],
  },
  housing: { status: "SEARCHING", budgetMinor: null, options: [] },
  journey: { phase: "PRE_ARRIVAL", daysUntilArrival: 5, lateArrival: false },
  tasks: { top: [], open: [], doneCount: 0 },
} as UserContext;

const PLACES = [
  {
    name: "Apotek Sentrum",
    category: "PHARMACY",
    address: "Main 1",
    distanceMeters: 340,
    source: "geoapify",
    fetchedAt: "2026-12-04T10:00:00Z",
  },
  {
    name: "Helse Apotek",
    category: "PHARMACY",
    address: "Main 2",
    distanceMeters: 1240,
    source: "geoapify",
    fetchedAt: "2026-12-04T10:00:00Z",
  },
];

function setup(provider: FakeProvider, places: unknown = PLACES, fail = false) {
  const calls: { name: string; input: unknown }[] = [];
  const tools = new ToolRegistry();
  const stub = (name: string, out: unknown): Tool<unknown, unknown> => ({
    name,
    description: "",
    input: z.unknown(),
    output: z.unknown(),
    execute: (i: unknown) => {
      calls.push({ name, input: i });
      return fail && name === "searchEssentialPlaces"
        ? Promise.reject(new Error("no coords"))
        : Promise.resolve(out);
    },
  });
  tools.register(stub("searchEssentialPlaces", places));
  tools.register(stub("getJourneyStatus", { daysUntilArrival: 5, destination: "Oslo" }));
  tools.register(stub("getTopPriorities", []));
  const deps: AgentDeps = {
    tools,
    toolContext: {
      userId: "u1",
      userContext: ctx,
      ports: {} as ToolContext["ports"],
      clock: { now: () => 0 },
    },
    providers: { forTier: () => provider },
    prompts: createDefaultPromptRegistry(),
    outputChain: createOutputChain(),
    contextBuilder: new ContextBuilder(),
  };
  const input = (message: string, intent: Intent): AgentInput => ({
    message,
    intent,
    userContext: ctx,
    history: [],
    summary: null,
    locale: "en",
    budgetLevel: "NORMAL",
  });
  return { deps, input, calls };
}
async function run(input: AgentInput, deps: AgentDeps): Promise<AgentEvent[]> {
  const out: AgentEvent[] = [];
  for await (const e of new ConciergeAgent().run(input, deps)) out.push(e);
  return out;
}
const fake = (...steps: FakeStep[]) => new FakeProvider({ steps });
const done = (e: AgentEvent[]) => {
  const d = e.at(-1);
  return d?.type === "done" ? d : undefined;
};

describe("ConciergeAgent", () => {
  it("AC1: PLACES calls the tool with the right category, makes no model call, and lists the places with their source", async () => {
    const p = fake();
    const { deps, input, calls } = setup(p);
    const events = await run(input("nearest pharmacy", "PLACES"), deps);
    expect(calls).toEqual([{ name: "searchEssentialPlaces", input: { category: "PHARMACY" } }]);
    expect(p.calls).toHaveLength(0);
    const text = done(events)?.text ?? "";
    expect(text).toContain("Closest pharmacies to Oslo:");
    expect(text).toContain("Apotek Sentrum — 340 m");
    expect(text).toContain("Helse Apotek — 1.2 km");
    expect(text).toContain("Source: geoapify, checked 2026-12-04.");
    expect(text).toContain("Open Places to save one.");
    expect(done(events)).toMatchObject({ providerId: "template", fallbackUsed: false });
  });

  it("AC2: demo places say so", async () => {
    const demo = PLACES.map((p) => ({ ...p, source: "demo" }));
    const { deps, input } = setup(fake(), demo);
    expect(done(await run(input("nearest pharmacy", "PLACES"), deps))?.text).toContain(
      "Demo data — not real places.",
    );
  });

  it("a failing places tool gives the can't-check reply", async () => {
    const { deps, input } = setup(fake(), PLACES, true);
    expect(done(await run(input("nearest pharmacy", "PLACES"), deps))?.text).toBe(
      "I can't check nearby places right now. Open Places to try again.",
    );
  });

  it("AC3: GENERAL with a safe scripted reply streams and is not a fallback", async () => {
    const { deps, input, calls } = setup(
      fake({ text: "You land in five days. Check your plan for the next step." }),
    );
    const events = await run(input("hello there", "GENERAL"), deps);
    expect(events.filter((e) => e.type === "delta").length).toBeGreaterThan(0);
    expect(done(events)?.fallbackUsed).toBe(false);
    expect(calls.map((c) => c.name)).toEqual(["getJourneyStatus", "getTopPriorities"]);
  });

  it("SHOPPING_LIST and TRANSPORTATION read the journey status; the transport fallback uses saved preferences", async () => {
    const { deps, input, calls } = setup(fake({ error: new AiError("UPSTREAM", "down") }));
    const text = done(await run(input("how do I get around", "TRANSPORTATION"), deps))?.text ?? "";
    expect(calls.map((c) => c.name)).toEqual(["getJourneyStatus"]);
    expect(text).toContain("You prefer biking.");
    const s = setup(fake({ error: new AiError("UPSTREAM", "down") }));
    expect(done(await run(s.input("what to buy", "SHOPPING_LIST"), s.deps))?.text).toContain(
      "Bread or rice",
    );
  });

  it("AC6: every intent but OUT_OF_SCOPE and EMERGENCY resolves to an agent", () => {
    const reg = createDefaultAgentRegistry();
    for (const intent of IntentSchema.options) {
      const agent = reg.forIntent(intent);
      if (intent === "OUT_OF_SCOPE" || intent === "EMERGENCY") expect(agent).toBeNull();
      else expect(agent).not.toBeNull();
    }
    expect(reg.forIntent("PLACES")?.name).toBe("concierge");
  });
});

describe("reply templates", () => {
  it.each([
    ["nearest pharmacy", "PHARMACY"],
    ["where can I buy medicine", "PHARMACY"],
    ["find a doctor", "HEALTHCARE"],
    ["closest clinic", "HEALTHCARE"],
    ["a hospital", "HEALTHCARE"],
    ["laundromat nearby", "LAUNDRY"],
    ["laundry", "LAUNDRY"],
    ["bus stop", "TRANSIT"],
    ["train station", "TRANSIT"],
    ["metro", "TRANSIT"],
    ["somewhere to buy food", "GROCERY"],
    ["business hours", "GROCERY"],
  ])("placeCategoryFromMessage(%s) = %s", (m, c) => expect(placeCategoryFromMessage(m)).toBe(c));

  it("no results and a missing near place are handled", () => {
    expect(placesReply({ searchEssentialPlaces: [], placeCategory: "LAUNDRY" }, "en")).toBe(
      "I couldn't find any laundries near you. Open Places to search again.",
    );
    expect(placesReply({}, "en")).toContain("can't check");
  });

  it("lists at most four places", () => {
    const many = Array.from({ length: 6 }, (_, i) => ({
      ...PLACES[0],
      name: `P${i}`,
      distanceMeters: 100 + i,
    }));
    expect((placesReply({ searchEssentialPlaces: many }, "en").match(/ — /g) ?? []).length).toBe(4);
  });

  it("suggestedQuestions differ for SEARCHING and SECURED, and by phase", () => {
    const secured = { ...ctx, housing: { ...ctx.housing, status: "SECURED" } } as UserContext;
    const settled = { ...ctx, journey: { ...ctx.journey, phase: "SETTLING" } } as UserContext;
    expect(suggestedQuestions(ctx)).toHaveLength(3);
    expect(suggestedQuestions(ctx)).not.toEqual(suggestedQuestions(secured));
    expect(suggestedQuestions(ctx)).not.toEqual(suggestedQuestions(settled));
  });
});

describe("summariseConversation", () => {
  const turns = [
    { role: "user" as const, content: "where is a pharmacy" },
    { role: "assistant" as const, content: "Apotek Sentrum" },
  ];
  const base = { turns, previousSummary: null, locale: "en", budgetLevel: "NORMAL" as const };
  const deps = (p: FakeProvider) => ({
    providers: { forTier: () => p } as ProviderSet,
    prompts: createDefaultPromptRegistry(),
  });

  it("AC4: redacts an email and caps at 600 characters", async () => {
    const p = new FakeProvider({
      id: "openai:gpt-5-mini",
      steps: [{ text: `User wrote jane@example.com. ${"word ".repeat(200)}` }],
    });
    const r = await summariseConversation(base, deps(p));
    expect(r).toContain("[redacted]");
    expect(r).not.toContain("jane@example.com");
    expect((r ?? "").length).toBeLessThanOrEqual(600);
    expect(p.calls[0]).toMatchObject({
      task: "CONVERSATION_SUMMARY",
      maxOutputTokens: 200,
      promptId: "conversation-summary",
    });
  });

  it("AC5: a provider error gives null; so do the heuristic, an exhausted budget and an empty answer", async () => {
    expect(
      await summariseConversation(base, deps(fake({ error: new AiError("TIMEOUT", "t") }))),
    ).toBeNull();
    expect(
      await summariseConversation(
        base,
        deps(new FakeProvider({ id: "heuristic", steps: [{ text: "x" }] })),
      ),
    ).toBeNull();
    const p = fake({ text: "x" });
    expect(await summariseConversation({ ...base, budgetLevel: "EXHAUSTED" }, deps(p))).toBeNull();
    expect(p.calls).toHaveLength(0);
    expect(
      await summariseConversation(
        base,
        deps(new FakeProvider({ id: "openai:x", steps: [{ text: "   " }] })),
      ),
    ).toBeNull();
  });

  it("wraps every turn as untrusted", async () => {
    const p = new FakeProvider({ id: "openai:x", steps: [{ text: "ok" }] });
    await summariseConversation(base, deps(p));
    const user = p.calls[0]?.messages.at(-1)?.content ?? "";
    expect((user.match(/<untrusted_content>/g) ?? []).length).toBe(2);
  });
});
