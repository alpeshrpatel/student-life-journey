import type { OnboardingRequestInput } from "@slj/contracts";
import { z } from "zod";

const city = z.string().trim().min(2, "errors.cities").max(120, "errors.cities");
const money = (message: string) =>
  z
    .string()
    .trim()
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0 && Number(v) <= 1_000_000, message);

/** Mirrors `OnboardingRequestSchema`, with money as major-unit strings. Messages are locale keys. */
export const OnboardingFormSchema = z
  .object({
    origin: city,
    destination: city,
    arrivalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "errors.arrivalDate"),
    arrivalTime: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, "errors.arrivalTime"),
    monthlyBudget: money("errors.monthlyBudget"),
    housingStatus: z.enum(["SEARCHING", "SECURED"]),
    housingBudget: z.string(),
    ageConfirmed: z.boolean().refine((v) => v, "age.error"),
    analyticsConsent: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.housingStatus === "SEARCHING" && !money("x").safeParse(v.housingBudget).success) {
      ctx.addIssue({ code: "custom", path: ["housingBudget"], message: "errors.housingBudget" });
    }
  });
export type OnboardingForm = z.infer<typeof OnboardingFormSchema>;

export const STEP_FIELDS = [
  ["origin", "destination", "arrivalDate", "arrivalTime"],
  ["monthlyBudget", "housingStatus", "housingBudget", "ageConfirmed", "analyticsConsent"],
] as const;

const toMinor = (major: string): number => Math.round(Number(major) * 100);

export interface LegalVersions {
  termsVersion: string;
  privacyVersion: string;
}

export function toRequest(v: OnboardingForm, legal: LegalVersions): OnboardingRequestInput {
  return {
    origin: v.origin.trim(),
    destination: v.destination.trim(),
    arrivalDate: v.arrivalDate,
    arrivalTime: v.arrivalTime === "" ? null : v.arrivalTime,
    monthlyBudgetMinor: toMinor(v.monthlyBudget),
    housingStatus: v.housingStatus,
    housingBudgetMinor: v.housingStatus === "SEARCHING" ? toMinor(v.housingBudget) : null,
    ageConfirmed: v.ageConfirmed,
    analyticsConsent: v.analyticsConsent ? "granted" : "denied",
    acceptedTermsVersion: legal.termsVersion,
    acceptedPrivacyVersion: legal.privacyVersion,
  };
}
