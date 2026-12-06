import type { Intake } from "@slj/contracts";
import type { Clock, HousingStatus, IsoDate, TransportPref } from "@slj/domain";
import { LEGAL_VERSIONS } from "../../config/legal.js";
import { ValidationError } from "../../shared/errors.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { Profile, ProfileRepository } from "../identity/ports.js";
import type { EventBus } from "../events/event-bus.js";
import { PLAN_LOCALE, type PlanService } from "../planning/plan-service.js";
import type {
  OnboardingSnapshotReader,
  RelocationProfile,
  RelocationRepository,
  RelocationResult,
} from "./ports.js";

export interface OnboardingInput {
  origin: string;
  destination: string;
  arrivalDate: IsoDate;
  arrivalTime: string | null;
  monthlyBudgetMinor: number | null;
  housingStatus: HousingStatus;
  housingBudgetMinor: number | null;
  transportPrefs: TransportPref[];
  ageConfirmed?: boolean | undefined;
  analyticsConsent?: "granted" | "denied" | undefined;
  acceptedTermsVersion?: string | undefined;
  acceptedPrivacyVersion?: string | undefined;
  intake?: Intake | null | undefined;
}

export interface OnboardingDeps {
  repo: RelocationRepository;
  profiles: ProfileRepository;
  snapshots: OnboardingSnapshotReader;
  plans: PlanService;
  events: EventBus;
  uow: () => UnitOfWork;
  clock: Clock;
}

/** Saves the onboarding answers and stages the baseline plan in the same atomic batch. */
export class OnboardingService {
  constructor(private readonly deps: OnboardingDeps) {}

  /**
   * Idempotent: a repeated call updates the same profile and reconciles the plan without
   * duplicates. Two database calls: one read batch and one commit. Geo fields stay `null`.
   */
  async complete(userId: string, input: OnboardingInput): Promise<RelocationResult> {
    const { repo, snapshots, plans, events, clock } = this.deps;
    const now = clock.now();
    const snapshot = await snapshots.load(userId);
    const preferences = this.attest(snapshot.preferences, input, now);
    const profile: RelocationProfile = {
      userId,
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
      intake: input.intake ?? null,
      homeLabel: null,
      homeLat: null,
      homeLng: null,
      onboardingCompletedAt: now,
      createdAt: snapshot.profile?.createdAt ?? now,
      updatedAt: now,
    };

    const uow = this.deps.uow();
    repo.stageUpsert(uow, profile);
    if (preferences !== snapshot.preferences) {
      this.deps.profiles.stageUpsert(uow, userId, preferences, now);
    }
    await plans.stageBaseline(uow, {
      userId,
      profile,
      locale: PLAN_LOCALE,
      trigger: "onboarding",
      existing: snapshot.tasks,
      latestVersion: snapshot.latestPlan?.version ?? 0,
      latestContextHash: snapshot.latestPlan?.contextHash ?? null,
    });
    if (snapshot.profile === null) events.publish(uow, { type: "OnboardingCompleted", userId });
    await uow.commit();
    return { profile, preferences };
  }

  /**
   * First onboarding records the age attestation and the accepted document versions (06 §15).
   * Later PUTs need neither. Returns the same object when nothing is to be written.
   */
  private attest(current: Profile, input: OnboardingInput, now: number): Profile {
    if (current.ageConfirmedAt === null) {
      const issues: { path: string[]; message: string }[] = [];
      if (input.ageConfirmed !== true) {
        issues.push({
          path: ["ageConfirmed"],
          message: "Confirm that you are 16 or older to continue.",
        });
      }
      if (input.acceptedTermsVersion !== LEGAL_VERSIONS.termsVersion) {
        issues.push({
          path: ["acceptedTermsVersion"],
          message: "Accept the current Terms to continue.",
        });
      }
      if (input.acceptedPrivacyVersion !== LEGAL_VERSIONS.privacyVersion) {
        issues.push({
          path: ["acceptedPrivacyVersion"],
          message: "Acknowledge the current Privacy Notice to continue.",
        });
      }
      if (issues.length > 0) throw new ValidationError("Request is invalid", { issues });
      return {
        ...current,
        ageConfirmedAt: now,
        termsVersion: LEGAL_VERSIONS.termsVersion,
        privacyVersion: LEGAL_VERSIONS.privacyVersion,
        analyticsConsent: input.analyticsConsent ?? "denied",
      };
    }
    if (
      input.analyticsConsent !== undefined &&
      input.analyticsConsent !== current.analyticsConsent
    ) {
      return { ...current, analyticsConsent: input.analyticsConsent };
    }
    return current;
  }

  async isOnboarded(userId: string): Promise<boolean> {
    const profile = await this.deps.repo.findByUser(userId);
    return profile?.onboardingCompletedAt != null;
  }
}
