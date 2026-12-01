import { describe, expect, it } from "vitest";

import { assessAffordability } from "./affordability.js";
import source from "./risk-checklist.ts?raw";
import { RISK_WARNING, evaluateHousing, riskWarning } from "./risk-checklist.js";
import type { HousingInputs } from "./types.js";

const inputs: HousingInputs = {
  currency: "EUR",
  rent: 90000,
  utilities: 8000,
  internet: 3000,
  transportation: 5000,
  laundry: 0,
  recurringFees: 0,
  deposit: 180000,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};

describe("risk checklist", () => {
  it("returns the mandated warning", () => {
    expect(RISK_WARNING).toBe(
      "Potential risk detected. Verify the property, landlord, lease, and payment method before sending money.",
    );
    expect(riskWarning(["NO_WRITTEN_LEASE"])).toBe(RISK_WARNING);
  });

  it("null when empty", () => {
    expect(riskWarning([])).toBeNull();
    const result = evaluateHousing({
      inputs,
      housingBudgetMinor: 120000,
      monthlyBudgetMinor: null,
      riskKeys: [],
    });
    expect(result.riskWarning).toBeNull();
    expect(result.rough).toBe(false);
    expect(result.currency).toBe("EUR");
  });

  it("de-duplicates and orders", () => {
    const result = evaluateHousing({
      inputs,
      housingBudgetMinor: null,
      monthlyBudgetMinor: null,
      riskKeys: ["PRESSURE_TO_DECIDE", "PAY_BEFORE_VIEWING", "PRESSURE_TO_DECIDE"],
      rough: true,
    });
    expect(result.riskKeys).toEqual(["PAY_BEFORE_VIEWING", "PRESSURE_TO_DECIDE"]);
    expect(result.rough).toBe(true);
  });

  it("evaluateHousing carries verdict unchanged when risks are present", () => {
    const base = { inputs, housingBudgetMinor: 120000, monthlyBudgetMinor: 300000 };
    const result = evaluateHousing({ ...base, riskKeys: ["UNTRACEABLE_PAYMENT"] });
    const plain = assessAffordability(base);
    expect(result.verdict).toBe(plain.verdict);
    expect(result.flags).toEqual(plain.flags);
    expect(result.riskWarning).toBe(RISK_WARNING);
  });

  it("module source has no reassurance words", () => {
    expect(source.length).toBeGreaterThan(0);
    expect(source).not.toMatch(/safe|verified|legitimate/i);
  });
});
