import { z } from "zod";

import { assessAffordability } from "./affordability.js";
import type { Affordability, AffordabilityInput } from "./affordability.js";

/**
 * Known scam signals the mover can tick (spec §3.5). The product cannot check a
 * listing, so a ticked signal only ever adds the fixed warning below.
 */
export const RISK_KEYS = [
  "PAY_BEFORE_VIEWING",
  "UNTRACEABLE_PAYMENT",
  "NO_WRITTEN_LEASE",
  "PRICE_FAR_BELOW_SIMILAR",
  "PRESSURE_TO_DECIDE",
] as const;
export const RiskKeySchema = z.enum(RISK_KEYS);
export type RiskKey = z.infer<typeof RiskKeySchema>;

/** Mandated text (spec §3.5); tested byte for byte. */
export const RISK_WARNING =
  "Potential risk detected. Verify the property, landlord, lease, and payment method before sending money.";

/** The mandated warning when at least one key is ticked, otherwise `null`. */
export function riskWarning(keys: readonly RiskKey[]): string | null {
  return keys.length > 0 ? RISK_WARNING : null;
}

export interface HousingEvaluation extends Affordability {
  currency: string;
  riskKeys: RiskKey[];
  riskWarning: string | null;
  rough: boolean;
}

/** Affordability plus the ticked signals; the signals never change the verdict. */
export function evaluateHousing(
  input: AffordabilityInput & { riskKeys: readonly RiskKey[]; rough?: boolean },
): HousingEvaluation {
  const ticked = new Set(input.riskKeys);
  const riskKeys = RISK_KEYS.filter((key) => ticked.has(key));
  return {
    ...assessAffordability(input),
    currency: input.inputs.currency,
    riskKeys,
    riskWarning: riskWarning(riskKeys),
    rough: input.rough ?? false,
  };
}
