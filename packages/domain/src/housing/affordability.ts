import { percentOf } from "../money/money.js";
import { monthlyCost } from "./cost.js";
import { moveInCost } from "./move-in.js";
import type { CostBreakdown, CostFlag, HousingInputs, Verdict } from "./types.js";

export interface AffordabilityInput {
  inputs: HousingInputs;
  housingBudgetMinor: number | null;
  monthlyBudgetMinor: number | null;
}

export interface Affordability {
  monthly: CostBreakdown;
  moveIn: CostBreakdown;
  verdict: Verdict;
  /** Monthly total as a whole percent of the housing budget. */
  budgetUsedPct: number | null;
  /** Monthly total minus the housing budget when positive, else null. */
  overByMinor: number | null;
  /** In the order of the flag table (spec §3.5). */
  flags: CostFlag[];
}

function verdictFor(totalMinor: number, housingBudgetMinor: number | null): Verdict {
  if (housingBudgetMinor === null || housingBudgetMinor === 0) {
    return "UNKNOWN";
  }
  if (totalMinor <= housingBudgetMinor) {
    return "COMPATIBLE";
  }
  if (totalMinor * 100 <= housingBudgetMinor * 110) {
    return "TIGHT";
  }
  return "OVER";
}

/**
 * Code-only housing verdict. Only the housing budget decides it; the monthly
 * (whole-life) budget is used for one flag and never as a fallback.
 */
export function assessAffordability(input: AffordabilityInput): Affordability {
  const { inputs, monthlyBudgetMinor } = input;
  const budget = input.housingBudgetMinor === 0 ? null : input.housingBudgetMinor;
  const monthly = monthlyCost(inputs);
  const moveIn = moveInCost(inputs);
  const verdict = verdictFor(monthly.totalMinor, budget);

  const flags: CostFlag[] = [];
  if (inputs.rent > 0 && inputs.deposit > 2 * inputs.rent) {
    flags.push("DEPOSIT_OVER_TWO_RENTS");
  }
  if (inputs.utilities === 0) {
    flags.push("UTILITIES_ZERO");
  }
  if (monthlyBudgetMinor !== null && inputs.rent * 2 > monthlyBudgetMinor) {
    flags.push("RENT_OVER_HALF_BUDGET");
  }
  if (inputs.rent > 0 && inputs.recurringFees * 10 > inputs.rent) {
    flags.push("HIGH_RECURRING_FEES");
  }
  if (budget !== null && moveIn.totalMinor > 3 * budget) {
    flags.push("MOVE_IN_OVER_THREE_BUDGETS");
  }

  return {
    monthly,
    moveIn,
    verdict,
    budgetUsedPct: budget === null ? null : percentOf(monthly.totalMinor, budget),
    overByMinor:
      budget !== null && monthly.totalMinor > budget ? monthly.totalMinor - budget : null,
    flags,
  };
}
