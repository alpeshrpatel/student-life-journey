import type { OnboardingRequestInput } from "@slj/contracts";
import { z } from "zod";
import { currencyDigits, parseMoneyInput } from "../../lib/money-input.js";

const city = z.string().trim().min(2, "errors.cities").max(120, "errors.cities");

/** The currencies the wizard offers; the profile's own currency is added when it is not here. */
export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "INR", "JPY", "CNY", "MXN"] as const;
export const TRANSPORT_PREFS = ["PUBLIC_TRANSIT", "WALKING", "BIKE", "CAR", "RIDESHARE"] as const;

const MAX_MAJOR = 1_000_000;

/** Minor units for what was typed, or null when it is empty, invalid, zero or over one million. */
export function budgetMinor(text: string, currency: string): number | null {
  const minor = parseMoneyInput(text, currency, "en");
  if (minor === null || minor <= 0) return null;
  return minor <= MAX_MAJOR * 10 ** currencyDigits(currency) ? minor : null;
}

/** Mirrors `OnboardingRequestSchema`, with money as major-unit strings. Messages are locale keys. */
const BaseSchema = z.object({
  origin: city,
  destination: city,
  arrivalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "errors.arrivalDate"),
  arrivalTime: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, "errors.arrivalTime"),
  currency: z.string().regex(/^[A-Z]{3}$/),
  monthlyBudget: z.string(),
  housingStatus: z.enum(["SEARCHING", "SECURED"]),
  housingBudget: z.string(),
  transportPrefs: z.array(z.enum(TRANSPORT_PREFS)).max(5),
  ageConfirmed: z.boolean().refine((v) => v, "age.error"),
  analyticsConsent: z.boolean(),
});

export const OnboardingFormSchema = BaseSchema.superRefine((v, ctx) => {
  if (budgetMinor(v.monthlyBudget, v.currency) === null) {
    ctx.addIssue({ code: "custom", path: ["monthlyBudget"], message: "errors.monthlyBudget" });
  }
  if (v.housingStatus === "SEARCHING" && budgetMinor(v.housingBudget, v.currency) === null) {
    ctx.addIssue({ code: "custom", path: ["housingBudget"], message: "errors.housingBudget" });
  }
});
export type OnboardingForm = z.infer<typeof OnboardingFormSchema>;

export const STEP_FIELDS = [
  ["origin", "destination", "arrivalDate", "arrivalTime"],
  ["currency", "monthlyBudget", "housingStatus", "housingBudget"],
  ["transportPrefs", "ageConfirmed", "analyticsConsent"],
] as const;

/** The step that owns a field, for jumping to the first error. */
export function stepOf(field: string): 0 | 1 | 2 {
  const index = STEP_FIELDS.findIndex((fields) => (fields as readonly string[]).includes(field));
  return index === 1 ? 1 : index === 2 ? 2 : 0;
}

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
    monthlyBudgetMinor: budgetMinor(v.monthlyBudget, v.currency),
    housingStatus: v.housingStatus,
    housingBudgetMinor:
      v.housingStatus === "SEARCHING" ? budgetMinor(v.housingBudget, v.currency) : null,
    transportPrefs: v.transportPrefs,
    ageConfirmed: v.ageConfirmed,
    analyticsConsent: v.analyticsConsent ? "granted" : "denied",
    acceptedTermsVersion: legal.termsVersion,
    acceptedPrivacyVersion: legal.privacyVersion,
  };
}

export const DEFAULT_VALUES: OnboardingForm = {
  origin: "",
  destination: "",
  arrivalDate: "",
  arrivalTime: "",
  currency: "USD",
  monthlyBudget: "",
  housingStatus: "SEARCHING",
  housingBudget: "",
  transportPrefs: ["PUBLIC_TRANSIT"],
  ageConfirmed: false,
  analyticsConsent: false,
};

/** A draft may hold an unticked age box; only submitting requires it. */
const DraftSchema = BaseSchema.extend({ ageConfirmed: z.boolean() });

export const DRAFT_KEY = "slj.onboarding.draft";

export interface Draft {
  step: 0 | 1 | 2;
  values: OnboardingForm;
}

/** Answers survive a visit to the Terms or Privacy page in the same tab (sessionStorage only). */
export function loadDraft(): Draft | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as { step?: unknown; values?: unknown };
    const values = DraftSchema.safeParse(parsed.values);
    if (!values.success) return null;
    const step = parsed.step === 1 ? 1 : parsed.step === 2 ? 2 : 0;
    return { step, values: values.data };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): void {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Storage can be unavailable (private mode); the wizard simply works without a draft.
  }
}

export function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear.
  }
}

/**
 * Prefill from a link such as `/onboarding?to=Phoenix&from=Pune`. Only plain place names are
 * accepted (letters, spaces, commas, dots, hyphens, apostrophes, up to 120); anything else is ignored.
 */
export function linkPrefill(
  search: string,
): Partial<Pick<OnboardingForm, "origin" | "destination">> {
  const params = new URLSearchParams(search);
  const place = (name: string): string | undefined => {
    const value = params.get(name)?.trim();
    return value !== undefined && value.length >= 2 && /^[\p{L}][\p{L} ,.'-]{1,119}$/u.test(value)
      ? value
      : undefined;
  };
  const destination = place("to");
  const origin = place("from");
  return {
    ...(destination === undefined ? {} : { destination }),
    ...(origin === undefined ? {} : { origin }),
  };
}
