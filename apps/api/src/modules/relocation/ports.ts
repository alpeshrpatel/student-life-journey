import type { Intake } from "@slj/contracts";
import type { HousingStatus, IsoDate, Task, TransportPref } from "@slj/domain";
import type { Profile } from "../identity/ports.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { PlanRecord } from "../planning/ports.js";

export interface RelocationProfile {
  userId: string;
  origin: string;
  destination: string;
  destinationCountryCode: string | null;
  destinationLat: number | null;
  destinationLng: number | null;
  destinationTz: string | null;
  arrivalDate: IsoDate;
  arrivalTime: string | null;
  monthlyBudgetMinor: number | null;
  housingStatus: HousingStatus;
  housingBudgetMinor: number | null;
  transportPrefs: TransportPref[];
  /** Start-flow answers; null for profiles made before the 2026-12-05 start flow. */
  intake: Intake | null;
  homeLabel: string | null;
  homeLat: number | null;
  homeLng: number | null;
  /** Epoch milliseconds. */
  onboardingCompletedAt: number | null;
  /** Epoch milliseconds. */
  createdAt: number;
  /** Epoch milliseconds. */
  updatedAt: number;
}

export type RelocationProfileInput = Omit<RelocationProfile, "userId" | "createdAt" | "updatedAt">;

export interface RelocationRepository {
  findByUser(userId: string): Promise<RelocationProfile | null>;
  /** Inserts or updates the profile in one statement; `createdAt` is kept on update. */
  upsert(userId: string, input: RelocationProfileInput, now: number): Promise<RelocationProfile>;
  /** Same insert-or-update as `upsert`, added to `uow` (createdAt is kept on update). */
  stageUpsert(uow: UnitOfWork, profile: RelocationProfile): void;
  /** Stores the geocoded destination (one statement); the profile's other fields are untouched. */
  setDestinationGeo(
    userId: string,
    geo: { lat: number; lng: number; countryCode: string | null; timeZone: string | null },
  ): Promise<void>;
}

/** Everything onboarding needs before writing, read in one database call. */
export interface OnboardingSnapshot {
  profile: RelocationProfile | null;
  tasks: Task[];
  latestPlan: PlanRecord | null;
  /** The caller's settings (defaults when none are saved), read in the same batch. */
  preferences: Profile;
}

/** A relocation profile together with the caller's settings (for the currency in responses). */
export interface RelocationResult {
  profile: RelocationProfile;
  preferences: Profile;
}

export interface OnboardingSnapshotReader {
  load(userId: string): Promise<OnboardingSnapshot>;
}
