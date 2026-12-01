import type { Clock, HousingStatus, IsoDate, TransportPref } from "@slj/domain";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { EventBus } from "../events/event-bus.js";
import type { PlanService } from "../planning/plan-service.js";
import type { OnboardingSnapshotReader, RelocationProfile, RelocationRepository } from "./ports.js";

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

/** Locale of generated plan text until the user profile table exists (S-R1-022). */
const PLAN_LOCALE = "en";

export interface OnboardingDeps {
  repo: RelocationRepository;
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
  async complete(userId: string, input: OnboardingInput): Promise<RelocationProfile> {
    const { repo, snapshots, plans, events, clock } = this.deps;
    const now = clock.now();
    const snapshot = await snapshots.load(userId);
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
      homeLabel: null,
      homeLat: null,
      homeLng: null,
      onboardingCompletedAt: now,
      createdAt: snapshot.profile?.createdAt ?? now,
      updatedAt: now,
    };

    const uow = this.deps.uow();
    repo.stageUpsert(uow, profile);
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
    return profile;
  }

  async isOnboarded(userId: string): Promise<boolean> {
    const profile = await this.deps.repo.findByUser(userId);
    return profile?.onboardingCompletedAt != null;
  }
}
