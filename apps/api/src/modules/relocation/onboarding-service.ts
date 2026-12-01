import type { Clock, HousingStatus, IsoDate, TransportPref } from "@slj/domain";
import type { RelocationProfile, RelocationRepository } from "./ports.js";

export interface OnboardingInput {
  origin: string;
  destination: string;
  arrivalDate: IsoDate;
  arrivalTime: string | null;
  monthlyBudgetMinor: number | null;
  housingStatus: HousingStatus;
  housingBudgetMinor: number | null;
  transportPrefs: TransportPref[];
}

/** Saves the onboarding answers as the user's relocation profile. */
export class OnboardingService {
  constructor(
    private readonly repo: RelocationRepository,
    private readonly clock: Clock,
  ) {}

  /** Idempotent: a repeated call updates the same profile. Geo fields stay `null` in R0. */
  async complete(userId: string, input: OnboardingInput): Promise<RelocationProfile> {
    const now = this.clock.now();
    return this.repo.upsert(
      userId,
      {
        origin: input.origin,
        destination: input.destination,
        destinationCountryCode: null,
        destinationLat: null,
        destinationLng: null,
        destinationTz: null,
        arrivalDate: input.arrivalDate,
        arrivalTime: input.arrivalTime,
        monthlyBudgetMinor: input.monthlyBudgetMinor,
        housingStatus: input.housingStatus,
        housingBudgetMinor: input.housingStatus === "SECURED" ? null : input.housingBudgetMinor,
        transportPrefs: [...new Set(input.transportPrefs)],
        homeLabel: null,
        homeLat: null,
        homeLng: null,
        onboardingCompletedAt: now,
      },
      now,
    );
  }

  async isOnboarded(userId: string): Promise<boolean> {
    const profile = await this.repo.findByUser(userId);
    return profile?.onboardingCompletedAt != null;
  }
}
