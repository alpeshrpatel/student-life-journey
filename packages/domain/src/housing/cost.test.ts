import { describe, expect, it } from "vitest";

import { monthlyCost } from "./cost.js";
import { moveInCost } from "./move-in.js";
import { HousingInputsSchema, MONTHLY_FIELDS, MOVE_IN_FIELDS } from "./types.js";
import type { HousingInputs } from "./types.js";

const zeros: HousingInputs = {
  currency: "USD",
  rent: 0,
  utilities: 0,
  internet: 0,
  transportation: 0,
  laundry: 0,
  recurringFees: 0,
  deposit: 0,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};

const sample: HousingInputs = {
  ...zeros,
  rent: 110000,
  utilities: 9000,
  internet: 5000,
  transportation: 7000,
  laundry: 3000,
  recurringFees: 0,
  deposit: 110000,
  applicationFee: 5000,
  connectivitySetup: 4000,
  furnitureSetup: 30000,
  initialGroceries: 12000,
  transportationSetup: 6000,
};

describe("housing cost", () => {
  it("sums monthly fields in order", () => {
    const result = monthlyCost(sample);
    expect(result.totalMinor).toBe(134000);
    expect(result.lines.map((line) => line.field)).toEqual([...MONTHLY_FIELDS]);
  });

  it("sums move-in with first month rent", () => {
    const result = moveInCost(sample);
    expect(result.totalMinor).toBe(277000);
    expect(result.lines[0]).toEqual({ field: "rent", amountMinor: 110000 });
    expect(result.lines.slice(1).map((line) => line.field)).toEqual([...MOVE_IN_FIELDS]);
  });

  it("all zeros", () => {
    expect(monthlyCost(zeros).totalMinor).toBe(0);
    expect(moveInCost(zeros).totalMinor).toBe(0);
    expect(monthlyCost(zeros).lines).toHaveLength(6);
  });

  it("handles maximum values without overflow", () => {
    const max = 100_000_000_00;
    const all = HousingInputsSchema.parse({
      ...Object.fromEntries(Object.keys(zeros).map((key) => [key, max])),
      currency: "USD",
    });
    expect(Number.isSafeInteger(monthlyCost(all).totalMinor)).toBe(true);
    expect(moveInCost(all).totalMinor).toBe(max * 7);
  });

  it("schema rejects fractions and negatives", () => {
    expect(() => HousingInputsSchema.parse({ ...sample, rent: 1100.5 })).toThrow();
    expect(() => HousingInputsSchema.parse({ ...sample, rent: -1 })).toThrow();
  });

  it("schema rejects lower-case currency", () => {
    expect(() => HousingInputsSchema.parse({ ...sample, currency: "usd" })).toThrow();
  });
});
