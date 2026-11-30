import type { DashboardResponse } from "@slj/contracts";
import { type Clock, computeFirstPriority, daysUntilArrival } from "@slj/domain";
import { OnboardingRequiredError } from "../../shared/errors.js";
import type { SessionUser } from "../identity/ports.js";
import type { RelocationRepository } from "../relocation/ports.js";

/** Currency is fixed until S-R1-022 derives it from the destination. */
const CURRENCY = "USD";

function firstWord(name: string | null): string | null {
  const word = name?.trim().split(/\s+/)[0];
  return word === undefined || word === "" ? null : word;
}

/** The home screen: where and when the move is, and the one thing to do next. */
export class DashboardService {
  constructor(
    private readonly relocation: RelocationRepository,
    private readonly clock: Clock,
  ) {}

  async get(user: SessionUser): Promise<DashboardResponse> {
    const profile = await this.relocation.findByUser(user.id);
    if (profile?.onboardingCompletedAt == null) {
      throw new OnboardingRequiredError();
    }
    const days = daysUntilArrival(profile.arrivalDate, this.clock.now(), profile.destinationTz);
    const first = computeFirstPriority({
      housingStatus: profile.housingStatus,
      daysUntilArrival: days,
      destination: profile.destination,
    });
    return {
      greetingName: firstWord(user.name),
      origin: profile.origin,
      destination: profile.destination,
      arrivalDate: profile.arrivalDate,
      arrivalTime: profile.arrivalTime,
      daysUntilArrival: days,
      housingStatus: profile.housingStatus,
      housingBudgetMinor: profile.housingBudgetMinor,
      currency: CURRENCY,
      topPriorities: [{ id: null, ...first, estimateMinutes: null }],
    };
  }
}
