import type { EvaluateHousingRequest } from "@slj/contracts";
import { evaluateHousing, type HousingEvaluation } from "@slj/domain";

export interface HousingBudgets {
  housingBudgetMinor: number | null;
  monthlyBudgetMinor: number | null;
}

/**
 * The same `evaluateHousing` the server calls, run on the device so the numbers appear at once and
 * work without a connection. No amount maths lives here (S-R2-007 AC5): it only forwards to the
 * domain package, so the two sides cannot drift.
 */
export function evaluateLocally(
  request: EvaluateHousingRequest,
  budgets: HousingBudgets,
): HousingEvaluation {
  return evaluateHousing({
    inputs: request.inputs,
    housingBudgetMinor: budgets.housingBudgetMinor,
    monthlyBudgetMinor: budgets.monthlyBudgetMinor,
    riskKeys: request.riskKeys,
  });
}

/** Structural equality for plain JSON values (key order does not matter). */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => key in right && sameJson(left[key], right[key]))
  );
}
