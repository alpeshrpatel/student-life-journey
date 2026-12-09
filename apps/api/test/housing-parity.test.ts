import { EvaluateHousingResponseSchema } from "@slj/contracts";
import { evaluateHousing, RISK_KEYS } from "@slj/domain";
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";

/**
 * S-R2-007 AC3: the web app runs `evaluateHousing` on the device and the server runs it too. This
 * pins both to one function: 50 generated inputs must come back from `POST /housing/evaluate`
 * exactly as the domain package computes them with the same budgets.
 */
const HOUSING_BUDGET = 125000;
const MONTHLY_BUDGET = 240000;
const FIELDS = [
  "rent",
  "utilities",
  "internet",
  "transportation",
  "laundry",
  "recurringFees",
  "deposit",
  "applicationFee",
  "connectivitySetup",
  "furnitureSetup",
  "initialGroceries",
  "transportationSetup",
] as const;

/** A simple linear congruential generator, so the same 50 cases run every time. */
function lcg(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe("housing evaluate parity (S-R2-007)", () => {
  it("AC3: the server answer equals the domain function for 50 generated inputs", async () => {
    const { cookie } = await signInAs("parity@example.com");
    const onboard = await exports.default.fetch(
      "http://example.com/api/v1/onboarding",
      authed(cookie, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...LEGAL_BODY,
          origin: "Chicago",
          destination: "Phoenix",
          arrivalDate: "2026-11-16",
          arrivalTime: "15:40",
          monthlyBudgetMinor: MONTHLY_BUDGET,
          housingStatus: "SEARCHING",
          housingBudgetMinor: HOUSING_BUDGET,
          transportPrefs: ["PUBLIC_TRANSIT"],
        }),
      }),
    );
    expect(onboard.status).toBe(200);

    const next = lcg(20261206);
    const riskKeys = RISK_KEYS;
    for (let i = 0; i < 50; i += 1) {
      const inputs: Record<string, number | string> = { currency: "USD" };
      for (const field of FIELDS) {
        // About a third of the amounts are zero, to hit the "missing" flags.
        inputs[field] = next() < 0.33 ? 0 : Math.floor(next() * 400_000);
      }
      const picked = riskKeys.filter(() => next() < 0.3);
      const res = await exports.default.fetch(
        "http://example.com/api/v1/housing/evaluate",
        authed(cookie, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ inputs, riskKeys: picked }),
        }),
      );
      expect(res.status, `case ${String(i)}`).toBe(200);
      const body = EvaluateHousingResponseSchema.parse(await res.json());
      const direct = evaluateHousing({
        inputs: inputs as never,
        housingBudgetMinor: HOUSING_BUDGET,
        monthlyBudgetMinor: MONTHLY_BUDGET,
        riskKeys: picked,
      });
      expect(body.evaluation, `case ${String(i)}`).toEqual(direct);
    }
  }, 60_000);
});
