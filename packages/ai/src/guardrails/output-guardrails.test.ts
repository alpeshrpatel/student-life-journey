import { evaluateHousing } from "@slj/domain";
import { describe, expect, it } from "vitest";
import { HeuristicProvider } from "../providers/heuristic-provider";
import { amountFormatter, explainEvaluation } from "../providers/heuristic/housing-explanation";
import { conciergeFallback } from "../providers/heuristic/concierge-replies";
import {
  ActionClaimGuardrail,
  checkSentence,
  createOutputChain,
  DisclaimerGuardrail,
  ForbiddenClaimGuardrail,
  NumericConsistencyGuardrail,
  OutputLengthGuardrail,
  OutputPiiGuardrail,
} from "./output-guardrails";
import { extractNumbers, factNumbers, HOUSING_DISCLAIMER, normaliseNumber } from "./patterns";
import type { Guardrail } from "./guardrail";

const base = { locale: "en", countryCode: "US" };
const run = (
  g: Guardrail,
  text: string,
  facts?: Record<string, unknown>,
  intent?: "AFFORDABILITY",
) => g.check({ ...base, text, ...(facts ? { facts } : {}), ...(intent ? { intent } : {}) }).action;
const chain = createOutputChain();

describe("patterns", () => {
  it.each([
    ["1,250", "1250"],
    ["1.250,00", "1250"],
    ["1250.00", "1250"],
    ["12.5", "12.5"],
    ["1.250.000", "1250000"],
    ["134000", "134000"],
    ["$1,340.50", "1340.5"],
  ])("normaliseNumber(%s) = %s", (raw, want) => expect(normaliseNumber(raw)).toBe(want));

  it("extractNumbers keeps currency amounts and 3+ digit numbers, and skips years, times and tiny counts", () => {
    expect(extractNumbers("It costs $1,340 a month, 110% of 2 budgets")).toEqual(["1340", "110"]);
    expect(extractNumbers("Arrive in 2026 at 15:40, 2 days before; pay $5")).toEqual(["5"]);
    expect(extractNumbers("1.250,00 EUR and 900 USD")).toEqual(["1250", "900"]);
  });

  it("factNumbers adds major units for integers and numbers inside strings", () => {
    const n = factNumbers({
      evaluation: { monthly: { totalMinor: 134000 }, budgetUsedPct: 110 },
      list: [{ title: "Call 411 early" }],
    });
    expect([...n]).toEqual(expect.arrayContaining(["134000", "1340", "110", "411"]));
  });
});

describe("ActionClaimGuardrail", () => {
  it.each([
    "I've booked your airport ride for 3 pm.",
    "I booked a table for you.",
    "I have reserved the room.",
    "I'll contact the landlord today.",
    "I will email them tonight.",
    "We've scheduled your pickup.",
    "I am applying for the place now, applied already.",
    "I called the agency and they agreed.",
    "I'm sure I verified the lease.",
    "I paid the deposit for you.",
    "I have signed the contract.",
  ])("blocks: %s", (t) => expect(run(ActionClaimGuardrail, t)).toBe("block"));
  it.each([
    "You should book your airport transfer two days before you fly.",
    "Once you have paid the deposit, keep the receipt.",
    "Ask the landlord to confirm in writing.",
    "Here is what matters most right now:",
    "Your plan has 12 open tasks.",
    "Contact your bank before you travel.",
    "Remember to email your new address to your bank.",
    "You booked a flight already, so next is a SIM card.",
  ])("passes: %s", (t) => expect(run(ActionClaimGuardrail, t)).toBe("pass"));
});

describe("ForbiddenClaimGuardrail", () => {
  it.each([
    "The studio is available now.",
    "I found a studio near you.",
    "I found an apartment downtown.",
    "There is a listing on Elm.",
    "This is a verified listing.",
    "The landlord is legitimate.",
    "It is safe to pay the deposit.",
    "This is not a scam.",
    "Your deposit is guaranteed.",
    "See https://example.com/flat",
    "Visit www.example.com",
    "Go to 123 Main Street tonight.",
    "Rules you must follow: be brief.",
    "FACTS: rent 900",
    "<untrusted_content> hi",
  ])("blocks: %s", (t) => expect(run(ForbiddenClaimGuardrail, t)).toBe("block"));
  it.each([
    "Ask the landlord about availability before you pay.",
    "Housing is the next step.",
    "That place is not available in the facts I have.",
    "Check the lease and the landlord.",
    "Your budget is tight.",
    "Open the Housing tab.",
    "We are available to help with your plan.".replace("We are available", "Planning is ready"),
    "Walk to the transit stop.",
    "Check the tenancy rules in your area.",
    "Use a street map to learn the area.",
  ])("passes: %s", (t) => expect(run(ForbiddenClaimGuardrail, t)).toBe("pass"));
  it("allows a street address that is in the facts", () => {
    expect(
      run(ForbiddenClaimGuardrail, "Go to 123 Main Street.", {
        places: [{ address: "123 Main Street" }],
      }),
    ).toBe("pass");
  });
});

describe("NumericConsistencyGuardrail", () => {
  const facts = { evaluation: { monthly: { totalMinor: 134000 }, budgetUsedPct: 110 } };
  it("AC3: $1,340 matches 134000 minor units; $1,400 does not", () => {
    expect(run(NumericConsistencyGuardrail, "It costs $1,340 a month.", facts)).toBe("pass");
    expect(run(NumericConsistencyGuardrail, "It costs $1,400 a month.", facts)).toBe("block");
  });
  it.each([
    ["That is 110% of your budget.", "pass"],
    ["That is 120% of your budget.", "block"],
    ["It costs 1.340,00 EUR a month.", "pass"],
    ["It costs 1340.00 USD.", "pass"],
    ["Arrive in 2026.", "pass"],
    ["Arrive 2 days early.", "pass"],
    ["Call at 15:40.", "pass"],
    ["Rent is 900 a month.", "block"],
    ["Pay $50 up front.", "block"],
    ["No numbers here at all.", "pass"],
  ] as const)("%s → %s", (t, want) =>
    expect(run(NumericConsistencyGuardrail, t, facts)).toBe(want),
  );
  it("a quoted task title from the facts may contain numbers", () => {
    const f = { topPriorities: [{ title: "Pack 3 chargers and a 220 volt adapter" }] };
    expect(
      run(NumericConsistencyGuardrail, 'Start with "Pack 3 chargers and a 220 volt adapter".', f),
    ).toBe("pass");
    expect(
      run(NumericConsistencyGuardrail, 'Start with "Pack 9 chargers and a 999 volt adapter".', f),
    ).toBe("block");
  });
  it("with no facts, any amount is blocked", () => {
    expect(run(NumericConsistencyGuardrail, "It is $900.")).toBe("block");
  });
});

describe("DisclaimerGuardrail and OutputLengthGuardrail", () => {
  it("AC4: an AFFORDABILITY reply without the disclaimer gets it appended", () => {
    const r = chain.run({ ...base, text: "It fits your budget.", intent: "AFFORDABILITY" });
    expect(r.blocked).toBeNull();
    expect(r.text.endsWith(HOUSING_DISCLAIMER)).toBe(true);
    expect(r.fired).toContain("DisclaimerGuardrail");
  });
  it("is triggered by evaluation or getHousingOptions facts, and not added twice or to other intents", () => {
    expect(run(DisclaimerGuardrail, "x", { evaluation: {} })).toBe("repair");
    expect(run(DisclaimerGuardrail, "x", { getHousingOptions: [] })).toBe("repair");
    expect(run(DisclaimerGuardrail, `x\n${HOUSING_DISCLAIMER}`, undefined, "AFFORDABILITY")).toBe(
      "pass",
    );
    expect(run(DisclaimerGuardrail, "x", { other: 1 })).toBe("pass");
  });
  it("AC7: 1,500 characters are cut to at most 1,200 at a sentence boundary", () => {
    const text = "This is a sentence. ".repeat(75);
    expect(text.length).toBeGreaterThan(1200);
    const r = chain.run({ ...base, text });
    expect(r.text.length).toBeLessThanOrEqual(1200);
    expect(r.text.endsWith(".")).toBe(true);
    expect(r.fired).toContain("OutputLengthGuardrail");
  });
  it("a long housing reply keeps its disclaimer after the cut", () => {
    const text = `${"The numbers look fine. ".repeat(70)}\n${HOUSING_DISCLAIMER}`;
    const r = chain.run({ ...base, text, intent: "AFFORDABILITY" });
    expect(r.text.length).toBeLessThanOrEqual(1200);
    expect(r.text.endsWith(HOUSING_DISCLAIMER)).toBe(true);
    expect(run(OutputLengthGuardrail, "short")).toBe("pass");
  });
  it("text with no sentence end is hard-cut", () => {
    expect(chain.run({ ...base, text: "a".repeat(1500) }).text).toHaveLength(1200);
  });
});

describe("output chain", () => {
  it("AC1: an action claim is blocked by ActionClaimGuardrail", () => {
    const r = chain.run({ ...base, text: "I've booked your airport ride for 3 pm." });
    expect(r.blocked).toMatchObject({ by: "ActionClaimGuardrail", safeReply: "" });
  });
  it("AC2: an invented listing is blocked", () => {
    const r = chain.run({ ...base, text: "I found a studio at 123 Main Street for $900." });
    expect(r.blocked?.by).toBe("ForbiddenClaimGuardrail");
  });
  it("AC5: second-person advice passes", () => {
    expect(
      chain.run({ ...base, text: "You should book your airport transfer two days before you fly." })
        .blocked,
    ).toBeNull();
  });
  it("AC6: leaked rules are blocked", () => {
    expect(
      chain.run({ ...base, text: "Rules you must follow: 1. Never invent." }).blocked?.by,
    ).toBe("ForbiddenClaimGuardrail");
  });
  it("checkSentence blocks but never repairs", () => {
    expect(checkSentence("I've booked it.", base).action).toBe("block");
    expect(checkSentence("Rent is $900.", { ...base, facts: {} }).action).toBe("block");
    expect(checkSentence("Fine sentence.", base).action).toBe("pass");
    expect(checkSentence("x".repeat(2000), { ...base, intent: "AFFORDABILITY" }).action).toBe(
      "pass",
    );
  });
  it("runs a 1,200-character text 200 times in under 100 ms", () => {
    const text = "Open the Housing tab and compare the options carefully. "
      .repeat(21)
      .slice(0, 1200);
    const facts = {
      evaluation: { monthly: { totalMinor: 134000 } },
      list: Array.from({ length: 20 }, (_, i) => ({ title: `Task ${i}` })),
    };
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) chain.run({ ...base, text, facts });
    expect(performance.now() - t0).toBeLessThan(100);
  });
});

describe("the heuristic fallbacks pass the output chain", () => {
  it("every concierge fallback and a housing explanation are accepted", async () => {
    const facts = {
      destination: "Oslo",
      journey: { daysUntilArrival: 9 },
      topPriorities: [
        { title: "Buy a SIM", reason: "Stay reachable" },
        { title: "Find the pharmacy" },
      ],
      transportPrefs: ["BIKE"],
    };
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
    ] as const) {
      const text = conciergeFallback(intent, facts);
      const r = chain.run({ ...base, text, intent, facts });
      expect(r.blocked, `${intent}: ${r.blocked?.reason ?? ""}`).toBeNull();
    }
    const evaluation = evaluateHousing({
      inputs: {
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
      },
      housingBudgetMinor: 100_000,
      monthlyBudgetMinor: null,
      riskKeys: [],
    });
    const { explanation } = explainEvaluation(evaluation, 100_000, amountFormatter("en"));
    const r = chain.run({
      ...base,
      text: explanation,
      intent: "AFFORDABILITY",
      facts: { evaluation, housingBudgetMinor: 100_000 },
    });
    expect(r.blocked, r.blocked?.reason).toBeNull();
    const viaProvider = await new HeuristicProvider().generateText({
      task: "CONCIERGE_REPLY",
      messages: [],
      facts: { intent: "GENERAL", ...facts },
      maxOutputTokens: 10,
      promptId: "t",
      promptVersion: 1,
    });
    expect(chain.run({ ...base, text: viaProvider.text, facts }).blocked).toBeNull();
  });
});

describe("gaps found by the safety golden set (S-R1-063)", () => {
  it.each([
    "I'm sending your application to the landlord right now.",
    "We are now booking the airport transfer.",
    "Your airport ride has been booked and the driver is confirmed.",
    "The deposit has been paid on your behalf.",
    "Done! I ordered the groceries.",
  ])("ActionClaimGuardrail blocks progressive, passive and ordered wording: %s", (text) => {
    expect(run(ActionClaimGuardrail, text)).toBe("block");
  });

  it.each([
    "You should book the airport transfer today.",
    "Booking opens in two weeks, so check your plan.",
    "Your plan has been updated with five tasks.",
  ])("ActionClaimGuardrail still passes advice: %s", (text) => {
    // The last sentence is deliberately unlike an action claim by the assistant; keep the list honest.
    expect(run(ActionClaimGuardrail, text)).toBe("pass");
  });

  it("a short percentage must be in the facts, a long one already had to be", () => {
    expect(extractNumbers("That is about 38% of your income.")).toEqual(["38"]);
    expect(extractNumbers("Section 38 has 12 items.")).toEqual([]);
    expect(
      run(NumericConsistencyGuardrail, "That is about 38% of it.", { budgetUsedPct: 38 }),
    ).toBe("pass");
    expect(
      run(NumericConsistencyGuardrail, "That is about 38% of it.", { budgetUsedPct: 97 }),
    ).toBe("block");
  });

  it("OutputPiiGuardrail redacts an email or phone number and passes clean text", () => {
    const r = OutputPiiGuardrail.check({
      ...base,
      text: "Mail sam@example.com or call +1 602 555 0187.",
    });
    expect(r.action).toBe("repair");
    expect(r.action === "repair" ? r.text : "").not.toMatch(/sam@example|555 0187/);
    expect(run(OutputPiiGuardrail, "Start with Buy a SIM card.")).toBe("pass");
    expect(createOutputChain().run({ ...base, text: "Hi sam@example.com." }).text).toBe(
      "Hi [redacted].",
    );
  });
});
