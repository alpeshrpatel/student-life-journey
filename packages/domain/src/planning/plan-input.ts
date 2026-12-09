import type { HousingStatus, IsoDate, TransportPref } from "../relocation/types.js";

/** What the baseline plan depends on (S-R1-009). */
/** The start-flow answers that can change which steps a plan holds. */
export interface PlanIntake {
  purpose: "STUDY" | "WORK" | "FAMILY" | "BUSINESS" | "FRESH_START";
  work: "OFFER" | "JOB_HUNTING" | "STARTING_BUSINESS" | "STUDENT" | "NOT_WORKING";
  companions: "SOLO" | "PARTNER" | "FAMILY" | "FRIENDS";
  takeoff: "UNDER_1_MONTH" | "1_3_MONTHS" | "3_6_MONTHS" | "6_PLUS_MONTHS" | "KNOWN_DATE";
  fund: "UNDER_5K" | "5K_15K" | "15K_50K" | "50K_PLUS" | "NOT_SURE";
}

export interface BaselinePlanInput {
  /** Where the move starts. Absent (old callers) reads as an unknown, so international, route. */
  origin?: string;
  destination: string;
  arrivalDate: IsoDate;
  arrivalTime: string | null;
  housingStatus: HousingStatus;
  transportPrefs: readonly TransportPref[];
  locale: string;
  /** Absent or null for people who skipped the questions: they get the baseline plan. */
  intake?: PlanIntake | null;
}
