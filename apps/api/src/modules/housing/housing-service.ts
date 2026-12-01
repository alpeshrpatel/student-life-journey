import type { EvaluateHousingRequest, EvaluateHousingResponse } from "@slj/contracts";
import { evaluateHousing } from "@slj/domain";
import { OnboardingRequiredError, ValidationError } from "../../shared/errors.js";
import type { SessionUser } from "../identity/ports.js";
import type { RelocationRepository } from "../relocation/ports.js";

/** Currency is fixed until S-R1-022 derives it from the destination. */
const CURRENCY = "USD";

/** Housing: "can I afford this place?". Every number comes from `@slj/domain`. */
export class HousingService {
  constructor(private readonly relocation: RelocationRepository) {}

  /** Stateless: evaluates the typed numbers against the profile's budgets; writes nothing. */
  async evaluate(
    user: SessionUser,
    body: EvaluateHousingRequest,
  ): Promise<EvaluateHousingResponse> {
    const profile = await this.relocation.findByUser(user.id);
    if (profile?.onboardingCompletedAt == null) {
      throw new OnboardingRequiredError();
    }
    if (body.inputs.currency !== CURRENCY) {
      throw new ValidationError("Request is invalid", {
        issues: [
          { path: "inputs.currency", message: `Amounts must be in ${CURRENCY}, your currency` },
        ],
      });
    }
    const evaluation = evaluateHousing({
      inputs: body.inputs,
      housingBudgetMinor: profile.housingBudgetMinor,
      monthlyBudgetMinor: profile.monthlyBudgetMinor,
      riskKeys: body.riskKeys,
    });
    return { evaluation, explanation: null };
  }
}
