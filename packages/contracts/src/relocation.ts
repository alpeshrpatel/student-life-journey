import {
  HousingStatusSchema,
  IsoDateSchema,
  TimeOfDaySchema,
  TransportPrefSchema,
} from "@slj/domain";
import { z } from "zod";
import { IsoInstantSchema } from "./common.js";

const MoneyMinor = z.number().int().positive().max(100_000_000);

/**
 * The five quick answers from the start flow (founder decision 2026-12-05). They describe the move;
 * none of them is visa, legal or financial advice. `arrivalEstimated` is true when the arrival date
 * was worked out from "When do you take off?" instead of typed.
 */
export const IntakeSchema = z.object({
  purpose: z.enum(["STUDY", "WORK", "FAMILY", "BUSINESS", "FRESH_START"]),
  work: z.enum(["OFFER", "JOB_HUNTING", "STARTING_BUSINESS", "STUDENT", "NOT_WORKING"]),
  companions: z.enum(["SOLO", "PARTNER", "FAMILY", "FRIENDS"]),
  takeoff: z.enum(["UNDER_1_MONTH", "1_3_MONTHS", "3_6_MONTHS", "6_PLUS_MONTHS", "KNOWN_DATE"]),
  fund: z.enum(["UNDER_5K", "5K_15K", "15K_50K", "50K_PLUS", "NOT_SURE"]),
  arrivalEstimated: z.boolean(),
});
export type Intake = z.infer<typeof IntakeSchema>;

export const OnboardingRequestSchema = z.object({
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  arrivalDate: IsoDateSchema,
  arrivalTime: TimeOfDaySchema.nullable().default(null),
  monthlyBudgetMinor: MoneyMinor.nullable(),
  housingStatus: HousingStatusSchema,
  housingBudgetMinor: MoneyMinor.nullable(),
  transportPrefs: z.array(TransportPrefSchema).max(5).default(["PUBLIC_TRANSIT"]),
  ageConfirmed: z.boolean().optional(),
  analyticsConsent: z.enum(["granted", "denied"]).optional(),
  acceptedTermsVersion: z.string().max(40).optional(),
  acceptedPrivacyVersion: z.string().max(40).optional(),
  intake: IntakeSchema.nullable().optional(),
});
// The housing budget may be empty while searching (2026-12-05): the start flow no longer asks for it;
// the Housing screen does, and every verdict already handles a missing budget.
export type OnboardingRequest = z.infer<typeof OnboardingRequestSchema>;
/** What a client sends: fields with defaults may be left out. */
export type OnboardingRequestInput = z.input<typeof OnboardingRequestSchema>;

/** Any subset of the onboarding answers (plus the coarse home label); at least one field. */
export const UpdateRelocationRequestSchema = z
  .object({
    origin: z.string().trim().min(2).max(120),
    destination: z.string().trim().min(2).max(120),
    arrivalDate: IsoDateSchema,
    arrivalTime: TimeOfDaySchema.nullable(),
    monthlyBudgetMinor: MoneyMinor.nullable(),
    housingStatus: HousingStatusSchema,
    housingBudgetMinor: MoneyMinor.nullable(),
    transportPrefs: z.array(TransportPrefSchema).max(5),
    homeLabel: z.string().trim().max(80).nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to change" });
export type UpdateRelocationRequest = z.infer<typeof UpdateRelocationRequestSchema>;

export const RelocationResponseSchema = z.object({
  origin: z.string(),
  destination: z.string(),
  arrivalDate: IsoDateSchema,
  arrivalTime: z.string().nullable(),
  monthlyBudgetMinor: z.number().int().nullable(),
  housingStatus: HousingStatusSchema,
  housingBudgetMinor: z.number().int().nullable(),
  transportPrefs: z.array(TransportPrefSchema),
  homeLabel: z.string().nullable(),
  intake: IntakeSchema.nullable(),
  currency: z.string().length(3),
  onboardingCompletedAt: IsoInstantSchema.nullable(),
});
export type RelocationResponse = z.infer<typeof RelocationResponseSchema>;
