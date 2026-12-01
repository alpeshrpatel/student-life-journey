import { sumMinor } from "../money/money.js";
import { MONTHLY_FIELDS } from "./types.js";
import type { CostBreakdown, CostLine, HousingInputs } from "./types.js";

/** Monthly cost (spec §3.5): rent + utilities + internet + transportation + laundry + recurring fees. */
export function monthlyCost(inputs: HousingInputs): CostBreakdown {
  const lines: CostLine[] = MONTHLY_FIELDS.map((field) => ({ field, amountMinor: inputs[field] }));
  return { totalMinor: sumMinor(lines.map((line) => line.amountMinor)), lines };
}
