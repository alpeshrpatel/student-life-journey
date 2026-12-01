import { sumMinor } from "../money/money.js";
import { MOVE_IN_FIELDS } from "./types.js";
import type { CostBreakdown, CostLine, HousingInputs } from "./types.js";

/** Move-in cost (spec §3.5): first month's rent, then the move-in fields in order. */
export function moveInCost(inputs: HousingInputs): CostBreakdown {
  const lines: CostLine[] = [
    { field: "rent", amountMinor: inputs.rent },
    ...MOVE_IN_FIELDS.map((field) => ({ field, amountMinor: inputs[field] })),
  ];
  return { totalMinor: sumMinor(lines.map((line) => line.amountMinor)), lines };
}
