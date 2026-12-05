import { describe, expect, it } from "vitest";
import { AiError } from "../core/errors";
import type { AIProvider } from "../core/provider";
import type { BudgetLevel, ProviderSet } from "../core/types";
import { FakeProvider } from "../providers/fake-provider";
import { IntentRouter } from "./intent-router";
import { RuleIntentClassifier } from "./rule-intent-classifier";
import { tagTopic } from "./topic-tagger";

const setOf = (p: AIProvider): ProviderSet => ({ forTier: () => p });
const route = (message: string, fake: FakeProvider, level: BudgetLevel = "NORMAL") =>
  new IntentRouter().route(message, { providers: setOf(fake), level, locale: "en", userId: "u1" });
const rule = (m: string) =>
  RuleIntentClassifier.classify(m, { provider: new FakeProvider(), locale: "en" });

describe("RuleIntentClassifier", () => {
  it.each([
    [
      "AFFORDABILITY",
      [
        "Can I afford this place?",
        "can i afford a studio",
        "what is the move-in cost",
        "this is too expensive",
        "is it within my budget",
        "rent of $1,100 is ok?",
      ],
    ],
    [
      "PLACES",
      [
        "nearest pharmacy please",
        "where can I buy bread",
        "closest laundromat",
        "anything near me",
        "find a clinic",
      ],
    ],
    [
      "TODAY_PLAN",
      [
        "What should I do today?",
        "what should i do next",
        "where do I start",
        "what's next",
        "plan for today",
      ],
    ],
    [
      "TOP_TASKS",
      ["most important tasks", "my top priorities", "what matters most", "top tasks please"],
    ],
    [
      "FLIGHT_PREP",
      ["before my flight", "packing tips", "airport pickup", "what to bring", "before I leave"],
    ],
    [
      "SHOPPING_LIST",
      ["what should I buy first", "shopping list please", "a grocery list", "first shop ideas"],
    ],
    [
      "TRANSPORTATION",
      [
        "how do I get around",
        "public transport options",
        "transit card",
        "a bus pass",
        "my commute",
        "can I bike",
      ],
    ],
  ] as const)("%s", async (intent, samples) => {
    for (const s of samples) expect(await rule(s), s).toBe(intent);
  });

  it("ten negatives match no rule", async () => {
    for (const s of [
      "I'm feeling a bit lost, any advice?",
      "hello",
      "thanks!",
      "tell me a joke",
      "how are you",
      "I am nervous about the move",
      "who built this",
      "what is your name",
      "good morning",
      "remind me later",
    ]) {
      expect(await rule(s), s).toBeNull();
    }
  });

  it("never produces OUT_OF_SCOPE or EMERGENCY", async () => {
    expect(await rule("someone is following me, I need an emergency exit")).not.toBe("EMERGENCY");
    expect(await rule("register for courses")).not.toBe("OUT_OF_SCOPE");
  });

  it("a message matching two rules follows table order: AFFORDABILITY before PLACES", async () => {
    expect(await rule("can I afford the pharmacy near me")).toBe("AFFORDABILITY");
  });
});

describe("IntentRouter", () => {
  it("AC1: a rule match costs no model call", async () => {
    const fake = new FakeProvider();
    const r = await route("Can I afford a place with rent of 1100?", fake);
    expect(r).toEqual({ intent: "AFFORDABILITY", routedBy: "rule", confidence: 1 });
    expect(fake.calls).toHaveLength(0);
  });

  it("AC2: when rules miss, the cheap model decides, as task INTENT_CLASSIFY", async () => {
    const fake = new FakeProvider({ steps: [{ json: { intent: "TODAY_PLAN", confidence: 0.8 } }] });
    const r = await route("I'm feeling a bit lost, any advice?", fake);
    expect(r).toMatchObject({ intent: "TODAY_PLAN", routedBy: "llm" });
    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0]).toMatchObject({
      task: "INTENT_CLASSIFY",
      promptId: "intent-classify",
      promptVersion: 1,
      maxOutputTokens: 20,
      temperature: 0,
      userId: "u1",
    });
    expect(fake.calls[0]?.facts).toEqual({});
    const user = fake.calls[0]?.messages.at(-1)?.content ?? "";
    expect(user).toContain("<untrusted_content>");
    expect(user).toContain("feeling a bit lost");
  });

  it("AC3: low confidence or a provider error gives GENERAL by default", async () => {
    const low = new FakeProvider({ steps: [{ json: { intent: "TODAY_PLAN", confidence: 0.3 } }] });
    expect(await route("I'm feeling a bit lost, any advice?", low)).toEqual({
      intent: "GENERAL",
      routedBy: "default",
      confidence: 0,
    });
    const broken = new FakeProvider({ steps: [{ error: new AiError("UPSTREAM", "down") }] });
    expect(await route("I'm feeling a bit lost, any advice?", broken)).toMatchObject({
      intent: "GENERAL",
      routedBy: "default",
    });
  });

  it("AC4: an exhausted budget never calls the provider, but rules still work", async () => {
    const fake = new FakeProvider({ steps: [{ json: { intent: "TODAY_PLAN", confidence: 0.9 } }] });
    expect(await route("I'm feeling a bit lost, any advice?", fake, "EXHAUSTED")).toMatchObject({
      intent: "GENERAL",
      routedBy: "default",
    });
    expect(fake.calls).toHaveLength(0);
    expect(await route("nearest pharmacy", fake, "EXHAUSTED")).toMatchObject({
      intent: "PLACES",
      routedBy: "rule",
    });
  });

  it("AC5: a model answer of OUT_OF_SCOPE or EMERGENCY is ignored", async () => {
    for (const intent of ["OUT_OF_SCOPE", "EMERGENCY"]) {
      const fake = new FakeProvider({ steps: [{ json: { intent, confidence: 0.99 } }] });
      expect(await route("I'm feeling a bit lost, any advice?", fake)).toMatchObject({
        intent: "GENERAL",
        routedBy: "default",
      });
    }
  });

  it("an empty message is GENERAL without any call, and custom classifier order is honoured", async () => {
    const fake = new FakeProvider();
    expect(await route("   ", fake)).toMatchObject({ intent: "GENERAL", routedBy: "default" });
    expect(fake.calls).toHaveLength(0);
    const only = new IntentRouter([RuleIntentClassifier]);
    expect(
      await only.route("hello", { providers: setOf(fake), level: "NORMAL", locale: "en" }),
    ).toMatchObject({ routedBy: "default" });
  });
});

describe("tagTopic", () => {
  it.each([
    ["where can I get a SIM card", "connectivity"],
    ["is this area safe at night", "safety"],
    ["how do I open a bank account", "money"],
    ["which bus goes downtown", "transport"],
    ["where is a good grocery store", "food"],
    ["I need a doctor", "health"],
    ["are there clubs to meet friends", "activities"],
    ["tell me something", "other"],
  ] as const)("%s → %s", (m, topic) => expect(tagTopic(m)).toBe(topic));
  it("AC6 and first match wins in the stated order", () => {
    expect(tagTopic("where can I get a SIM card")).toBe("connectivity");
    expect(tagTopic("is my wifi safe")).toBe("connectivity");
  });
});
