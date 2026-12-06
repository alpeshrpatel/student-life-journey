import { describe, expect, it } from "vitest";
import { evaluateLocally, sameJson } from "./local-housing.js";
import source from "./local-housing.ts?raw";

const INPUTS = {
  currency: "USD",
  rent: 110000,
  utilities: 0,
  internet: 0,
  transportation: 0,
  laundry: 0,
  recurringFees: 0,
  deposit: 330000,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};

describe("evaluateLocally", () => {
  it("AC1: gives totals, verdict, flags and the risk warning with a cached budget", () => {
    const result = evaluateLocally(
      { inputs: INPUTS, riskKeys: ["NO_WRITTEN_LEASE"] },
      { housingBudgetMinor: 100000, monthlyBudgetMinor: 150000 },
    );
    expect(result.monthly.totalMinor).toBe(110000);
    expect(result.verdict).toBe("TIGHT");
    expect(result.flags).toEqual([
      "DEPOSIT_OVER_TWO_RENTS",
      "UTILITIES_ZERO",
      "RENT_OVER_HALF_BUDGET",
      "MOVE_IN_OVER_THREE_BUDGETS",
    ]);
    expect(result.riskWarning).not.toBeNull();
  });

  it("returns UNKNOWN when no budget has ever been loaded", () => {
    const result = evaluateLocally(
      { inputs: INPUTS, riskKeys: [] },
      { housingBudgetMinor: null, monthlyBudgetMinor: null },
    );
    expect(result.verdict).toBe("UNKNOWN");
  });

  it("AC5: the file does arithmetic on no money amounts (it only forwards to the domain)", () => {
    expect(source).not.toMatch(/Minor\s*[-+*/]|[-+*/]\s*\w*Minor/);
  });
});

describe("sameJson", () => {
  it("ignores key order and compares nested values", () => {
    expect(sameJson({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(sameJson({ a: 1 }, { a: 2 })).toBe(false);
    expect(sameJson({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(sameJson([1], { 0: 1 })).toBe(false);
    expect(sameJson(null, {})).toBe(false);
  });
});
