import { describe, expect, it } from "vitest";

import { assessAffordability } from "./affordability.js";
import type { HousingInputs } from "./types.js";

const base: HousingInputs = {
  currency: "USD",
  rent: 100000,
  utilities: 10000,
  internet: 0,
  transportation: 0,
  laundry: 0,
  recurringFees: 0,
  deposit: 100000,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};

/** Builds inputs whose monthly total is exactly `total` (rent + utilities 10000). */
function withTotal(total: number): HousingInputs {
  return { ...base, rent: total - 10000, deposit: 0 };
}

function assess(inputs: HousingInputs, housing: number | null, monthly: number | null = null) {
  return assessAffordability({ inputs, housingBudgetMinor: housing, monthlyBudgetMinor: monthly });
}

describe("assessAffordability verdict", () => {
  it("COMPATIBLE at exactly the budget (AC1)", () => {
    const result = assess(withTotal(125000), 125000);
    expect(result.verdict).toBe("COMPATIBLE");
    expect(result.budgetUsedPct).toBe(100);
    expect(result.overByMinor).toBeNull();
  });

  it("TIGHT at exactly 110% and OVER one minor unit later (AC2)", () => {
    expect(assess(withTotal(137500), 125000).verdict).toBe("TIGHT");
    const over = assess(withTotal(137501), 125000);
    expect(over.verdict).toBe("OVER");
    expect(over.overByMinor).toBe(12501);
  });

  it("UNKNOWN without a housing budget (AC3)", () => {
    const result = assess({ ...base, furnitureSetup: 10_000_000 }, null);
    expect(result.verdict).toBe("UNKNOWN");
    expect(result.budgetUsedPct).toBeNull();
    expect(result.flags).not.toContain("MOVE_IN_OVER_THREE_BUDGETS");
    expect(assess(base, 0).verdict).toBe("UNKNOWN");
  });

  it("never falls back to the monthly budget (AC4)", () => {
    const result = assess({ ...base, rent: 100000 }, null, 240000);
    expect(result.verdict).toBe("UNKNOWN");
  });
});

describe("assessAffordability flags", () => {
  it("DEPOSIT_OVER_TWO_RENTS fires and does not fire", () => {
    expect(assess({ ...base, deposit: 200001 }, null).flags).toContain("DEPOSIT_OVER_TWO_RENTS");
    expect(assess({ ...base, deposit: 200000 }, null).flags).not.toContain(
      "DEPOSIT_OVER_TWO_RENTS",
    );
    expect(assess({ ...base, rent: 0, deposit: 50000 }, null).flags).not.toContain(
      "DEPOSIT_OVER_TWO_RENTS",
    );
  });

  it("UTILITIES_ZERO fires and does not fire", () => {
    expect(assess({ ...base, utilities: 0 }, null).flags).toContain("UTILITIES_ZERO");
    expect(assess(base, null).flags).not.toContain("UTILITIES_ZERO");
  });

  it("RENT_OVER_HALF_BUDGET fires and does not fire", () => {
    expect(assess(base, null, 199999).flags).toContain("RENT_OVER_HALF_BUDGET");
    expect(assess(base, null, 200000).flags).not.toContain("RENT_OVER_HALF_BUDGET");
    expect(assess(base, null, null).flags).not.toContain("RENT_OVER_HALF_BUDGET");
  });

  it("HIGH_RECURRING_FEES fires and does not fire", () => {
    expect(assess({ ...base, recurringFees: 10001 }, null).flags).toContain("HIGH_RECURRING_FEES");
    expect(assess({ ...base, recurringFees: 10000 }, null).flags).not.toContain(
      "HIGH_RECURRING_FEES",
    );
  });

  it("MOVE_IN_OVER_THREE_BUDGETS fires and does not fire", () => {
    // move-in = rent 100000 + deposit 100000 = 200000
    expect(assess(base, 66666).flags).toContain("MOVE_IN_OVER_THREE_BUDGETS");
    expect(assess(base, 66667).flags).not.toContain("MOVE_IN_OVER_THREE_BUDGETS");
  });

  it("flags keep table order", () => {
    const result = assess(
      { ...base, deposit: 300000, utilities: 0, recurringFees: 20000 },
      10000,
      100000,
    );
    expect(result.flags).toEqual([
      "DEPOSIT_OVER_TWO_RENTS",
      "UTILITIES_ZERO",
      "RENT_OVER_HALF_BUDGET",
      "HIGH_RECURRING_FEES",
      "MOVE_IN_OVER_THREE_BUDGETS",
    ]);
  });
});
