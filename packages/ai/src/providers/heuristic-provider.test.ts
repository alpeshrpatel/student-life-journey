import { evaluateHousing, type HousingEvaluation, type HousingInputs } from "@slj/domain";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { AiTask, StreamChunk, TextRequest } from "../core/provider";
import {
  HousingExplanationSchema,
  IntentClassificationSchema,
  ListingExtractionSchema,
  PlanEnhancementSchema,
} from "../schemas";
import { conciergeFallback } from "./heuristic/concierge-replies";
import { amountFormatter, explainEvaluation, FLAG_TIPS } from "./heuristic/housing-explanation";
import { HeuristicProvider } from "./heuristic-provider";

const req = (task: AiTask, facts: Record<string, unknown> = {}): TextRequest => ({
  task,
  messages: [],
  facts,
  maxOutputTokens: 100,
  promptId: "t",
  promptVersion: 1,
  userId: "u",
});
const inputs = (over: Partial<HousingInputs> = {}): HousingInputs => ({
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
  ...over,
});
const evalOf = (budget: number | null, over: Partial<HousingInputs> = {}): HousingEvaluation =>
  evaluateHousing({
    inputs: inputs(over),
    housingBudgetMinor: budget,
    monthlyBudgetMinor: null,
    riskKeys: [],
  });
const p = new HeuristicProvider();
const fmt = amountFormatter("en");

async function streamed(r: TextRequest): Promise<{ text: string; chunks: StreamChunk[] }> {
  const chunks: StreamChunk[] = [];
  for await (const c of p.streamText(r)) chunks.push(c);
  return { chunks, text: chunks.map((c) => (c.type === "delta" ? c.text : "")).join("") };
}

describe("concierge replies", () => {
  const prios = [
    { title: "Book a SIM", reason: "Stay reachable" },
    { title: "Find the pharmacy" },
    { title: "Buy a transit pass" },
    { title: "Fourth item" },
  ];
  it("AC1: TODAY_PLAN lists exactly three titles in order", () => {
    const t = conciergeFallback("TODAY_PLAN", {
      topPriorities: prios,
      destination: "Lyon",
      journey: { daysUntilArrival: 3 },
    });
    expect(t).toContain("3 days until you land in Lyon.");
    expect(t).toContain("1. Book a SIM (Stay reachable)");
    expect(t.indexOf("Book a SIM")).toBeLessThan(t.indexOf("Find the pharmacy"));
    expect(t.indexOf("Find the pharmacy")).toBeLessThan(t.indexOf("Buy a transit pass"));
    expect(t).not.toContain("Fourth item");
  });
  it("TOP_TASKS lists up to five", () => {
    const t = conciergeFallback("TOP_TASKS", {
      topPriorities: [...prios, { title: "Fifth" }, { title: "Sixth" }],
    });
    expect(t).toContain("5. Fifth");
    expect(t).not.toContain("Sixth");
  });
  it("FLIGHT_PREP adds the user's own tasks", () => {
    const t = conciergeFallback("FLIGHT_PREP", { openTasks: [{ title: "Pack adapter" }] });
    expect(t).toContain("Pack adapter");
  });
  it("AFFORDABILITY and PLACES point to the right tab", () => {
    expect(conciergeFallback("AFFORDABILITY", {})).toContain("Housing tab");
    expect(conciergeFallback("PLACES", {})).toContain("Places tab");
  });
  it("SHOPPING_LIST has twelve generic items", () => {
    expect(conciergeFallback("SHOPPING_LIST", {}).split("\n- ")).toHaveLength(13);
  });
  it("TRANSPORTATION follows the first known preference and has no prices", () => {
    const t = conciergeFallback("TRANSPORTATION", { transportPrefs: ["BIKE"] });
    expect(t).toContain("biking");
    expect(t).not.toMatch(/\d/);
    expect(conciergeFallback("TRANSPORTATION", {})).toContain("public transit");
  });
  it("OUT_OF_SCOPE redirects and EMERGENCY names no number", () => {
    expect(conciergeFallback("OUT_OF_SCOPE", {})).toContain("outside what I cover");
    expect(conciergeFallback("EMERGENCY", {})).toContain("emergency services");
    expect(conciergeFallback("EMERGENCY", {})).not.toMatch(/\d/);
  });
  it("GENERAL gives a status line and suggested questions; arrival-day and past wording", () => {
    const t = conciergeFallback("GENERAL", {
      destination: "Oslo",
      journey: { daysUntilArrival: 1 },
    });
    expect(t).toContain("1 day until you land in Oslo.");
    expect(t).toContain("What should I do today?");
    expect(
      conciergeFallback("GENERAL", { destination: "Oslo", journey: { daysUntilArrival: 0 } }),
    ).toContain("arrival day");
    expect(
      conciergeFallback("GENERAL", { destination: "Oslo", journey: { daysUntilArrival: -4 } }),
    ).toContain("4 days");
  });
  it("junk facts fall back to the generic line", () => {
    expect(conciergeFallback("TODAY_PLAN", { topPriorities: "nope", destination: 5 })).toContain(
      "Open your plan",
    );
  });
});

describe("explainEvaluation", () => {
  it("COMPATIBLE: monthly and percentage", () => {
    const e = evalOf(200_000);
    const r = explainEvaluation(e, 200_000, fmt);
    expect(r.explanation).toContain("$1,050.00");
    expect(r.explanation).toContain(`${e.budgetUsedPct}%`);
    expect(r.explanation).not.toContain("over your housing budget");
  });
  it("TIGHT and OVER mention the amount over", () => {
    const tight = evalOf(100_000);
    expect(tight.verdict).toBe("TIGHT");
    expect(explainEvaluation(tight, 100_000, fmt).explanation).toContain(
      "$50.00 over your housing budget",
    );
    const over = evalOf(50_000);
    expect(over.verdict).toBe("OVER");
    expect(explainEvaluation(over, 50_000, fmt).explanation).toContain("over your housing budget");
  });
  it("UNKNOWN asks for a budget", () => {
    expect(explainEvaluation(evalOf(null), null, fmt).explanation).toContain(
      "Add a housing budget in Settings",
    );
  });
  it("one tip per flag, at most four, from fixed text", () => {
    const e = evalOf(200_000, { deposit: 500_000, utilities: 0 });
    const r = explainEvaluation(e, 200_000, fmt);
    expect(r.tips).toEqual(e.flags.slice(0, 4).map((f) => FLAG_TIPS[f]));
    expect(r.tips.length).toBeGreaterThan(0);
  });
});

describe("HeuristicProvider", () => {
  it("has a stable identity and zero usage", async () => {
    expect(p.id).toBe("heuristic");
    const r = await p.generateText(req("CONCIERGE_REPLY", { intent: "GENERAL" }));
    expect(r.usage).toEqual({ inputTokens: 0, outputTokens: 0 });
    expect(r.providerId).toBe("heuristic");
  });
  it("AC2: HOUSING_EXPLAIN states the monthly total and percentage and no other 3+ digit number", async () => {
    const e = evalOf(100_000);
    const budgetFacts = { evaluation: e, housingBudgetMinor: 100_000, locale: "en" };
    const r = await p.generateStructured({
      ...req("HOUSING_EXPLAIN", budgetFacts),
      schema: HousingExplanationSchema,
      schemaName: "HousingExplanation",
    });
    expect(r.data.explanation).toContain("$1,050.00");
    expect(r.data.explanation).toContain(`${e.budgetUsedPct}%`);
    const stripped = r.data.explanation
      .replace(/\$[\d,]+\.\d{2}/g, "")
      .replace(`${e.budgetUsedPct}%`, "");
    expect(stripped).not.toMatch(/\d{3,}/);
  });
  it("AC3: PLAN_ENHANCE keeps the baseline and validates", async () => {
    const r = await p.generateStructured({
      ...req("PLAN_ENHANCE", { baselineSummary: "Baseline stands." }),
      schema: PlanEnhancementSchema,
      schemaName: "PlanEnhancement",
    });
    expect(r.data).toEqual({ summary: "Baseline stands.", reasons: [], extraTasks: [] });
  });
  it("INTENT_CLASSIFY and LISTING_EXTRACT give empty answers", async () => {
    const i = await p.generateStructured({
      ...req("INTENT_CLASSIFY"),
      schema: IntentClassificationSchema,
      schemaName: "I",
    });
    expect(i.data).toEqual({ intent: "GENERAL", confidence: 0 });
    const l = await p.generateStructured({
      ...req("LISTING_EXTRACT"),
      schema: ListingExtractionSchema,
      schemaName: "L",
    });
    expect(l.data).toEqual({ fields: [], riskSignals: [] });
  });
  it("CONVERSATION_SUMMARY is empty", async () => {
    expect((await p.generateText(req("CONVERSATION_SUMMARY"))).text).toBe("");
  });
  it("AC4: empty facts never throw for any task", async () => {
    const tasks: AiTask[] = [
      "INTENT_CLASSIFY",
      "PLAN_ENHANCE",
      "HOUSING_EXPLAIN",
      "LISTING_EXTRACT",
      "CONCIERGE_REPLY",
      "CONVERSATION_SUMMARY",
    ];
    for (const t of tasks) {
      await expect(p.generateText(req(t))).resolves.toBeDefined();
      await expect(streamed(req(t))).resolves.toBeDefined();
    }
    const r = await p.generateStructured({
      ...req("HOUSING_EXPLAIN"),
      schema: HousingExplanationSchema,
      schemaName: "H",
    });
    expect(r.data.explanation.length).toBeGreaterThan(0);
  });
  it("a structured call with no heuristic answer is INVALID_OUTPUT", async () => {
    await expect(
      p.generateStructured({
        ...req("CONCIERGE_REPLY"),
        schema: z.object({ a: z.string() }),
        schemaName: "A",
      }),
    ).rejects.toMatchObject({ kind: "INVALID_OUTPUT" });
  });
  it("streams sentence-sized chunks that rejoin to the full text, then done", async () => {
    const r = req("CONCIERGE_REPLY", {
      intent: "GENERAL",
      destination: "Oslo",
      journey: { daysUntilArrival: 5 },
    });
    const { chunks, text } = await streamed(r);
    expect(text).toBe((await p.generateText(r)).text);
    expect(chunks.filter((c) => c.type === "delta").length).toBeGreaterThan(2);
    expect(chunks.at(-1)).toMatchObject({ type: "done", providerId: "heuristic" });
  });
  it("same input gives same output", async () => {
    const r = req("CONCIERGE_REPLY", { intent: "TODAY_PLAN", topPriorities: [{ title: "A" }] });
    expect((await p.generateText(r)).text).toBe((await p.generateText(r)).text);
  });
  it("AC5: no link, brand-free promises or availability claims in any output", async () => {
    const e = evalOf(100_000);
    const outputs: string[] = [];
    for (const intent of [
      "TODAY_PLAN",
      "TOP_TASKS",
      "FLIGHT_PREP",
      "AFFORDABILITY",
      "PLACES",
      "SHOPPING_LIST",
      "TRANSPORTATION",
      "GENERAL",
      "OUT_OF_SCOPE",
      "EMERGENCY",
    ]) {
      outputs.push((await p.generateText(req("CONCIERGE_REPLY", { intent }))).text);
    }
    const ex = explainEvaluation(e, 100_000, fmt);
    outputs.push(ex.explanation, ...ex.tips, ...Object.values(FLAG_TIPS));
    for (const o of outputs) {
      expect(o).not.toMatch(/http|verified|available|booked/i);
      expect(o).not.toMatch(/[€£¥]/);
    }
  });
});
