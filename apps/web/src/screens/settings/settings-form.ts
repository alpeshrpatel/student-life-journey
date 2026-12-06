import type {
  MeResponse,
  RelocationResponse,
  UpdateMeRequest,
  UpdateRelocationRequest,
} from "@slj/contracts";
import { z } from "zod";
import { currencyDigits, minorToInputText, parseMoneyInput } from "../../lib/money-input.js";

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "INR", "JPY", "CNY", "MXN"] as const;
export const TRANSPORT_PREFS = ["PUBLIC_TRANSIT", "WALKING", "BIKE", "CAR", "RIDESHARE"] as const;

const MAX_MAJOR = 1_000_000;

/** Minor units for what was typed, or null when it is empty, invalid, zero or over one million. */
export function budgetMinor(text: string, currency: string): number | null {
  const minor = parseMoneyInput(text, currency, "en");
  if (minor === null || minor <= 0) return null;
  return minor <= MAX_MAJOR * 10 ** currencyDigits(currency) ? minor : null;
}

const city = z.string().trim().min(2, "errors.cities").max(120, "errors.cities");

const BaseSchema = z.object({
  displayName: z.string().trim().max(60, "errors.displayName"),
  origin: city,
  destination: city,
  arrivalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "errors.arrivalDate"),
  arrivalTime: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, "errors.arrivalTime"),
  monthlyBudget: z.string(),
  homeLabel: z.string().trim().max(80, "errors.homeLabel"),
  housingStatus: z.enum(["SEARCHING", "SECURED"]),
  housingBudget: z.string(),
  transportPrefs: z.array(z.enum(TRANSPORT_PREFS)).max(5),
  locale: z.enum(["en", "es", "zh-Hans"]),
  currency: z.string().regex(/^[A-Z]{3}$/),
  units: z.enum(["metric", "imperial"]),
  analyticsConsent: z.boolean(),
});

/** Messages are locale keys in the `settings` namespace. */
export const SettingsFormSchema = BaseSchema.superRefine((v, ctx) => {
  if (v.monthlyBudget.trim() !== "" && budgetMinor(v.monthlyBudget, v.currency) === null) {
    ctx.addIssue({ code: "custom", path: ["monthlyBudget"], message: "errors.monthlyBudget" });
  }
  // Optional since the start flow stopped asking for it; the Housing screen asks instead.
  if (
    v.housingStatus === "SEARCHING" &&
    v.housingBudget.trim() !== "" &&
    budgetMinor(v.housingBudget, v.currency) === null
  ) {
    ctx.addIssue({ code: "custom", path: ["housingBudget"], message: "errors.housingBudget" });
  }
});
export type SettingsValues = z.infer<typeof SettingsFormSchema>;

export function initialValues(rel: RelocationResponse, me: MeResponse): SettingsValues {
  const currency = me.profile.currency;
  const text = (minor: number | null) => (minor === null ? "" : minorToInputText(minor, currency));
  return {
    displayName: me.profile.displayName ?? "",
    origin: rel.origin,
    destination: rel.destination,
    arrivalDate: rel.arrivalDate,
    arrivalTime: rel.arrivalTime ?? "",
    monthlyBudget: text(rel.monthlyBudgetMinor),
    homeLabel: rel.homeLabel ?? "",
    housingStatus: rel.housingStatus,
    housingBudget: text(rel.housingBudgetMinor),
    transportPrefs: [...rel.transportPrefs],
    locale: me.profile.locale,
    currency,
    units: me.profile.units,
    analyticsConsent: me.profile.analyticsConsent === "granted",
  };
}

export const RELOCATION_KEYS = [
  "origin",
  "destination",
  "arrivalDate",
  "arrivalTime",
  "monthlyBudget",
  "homeLabel",
  "housingStatus",
  "housingBudget",
  "transportPrefs",
] as const satisfies readonly (keyof SettingsValues)[];
export const PROFILE_KEYS = [
  "displayName",
  "locale",
  "currency",
  "units",
  "analyticsConsent",
] as const satisfies readonly (keyof SettingsValues)[];

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const changed = (v: SettingsValues, base: SettingsValues, key: keyof SettingsValues): boolean =>
  !same(v[key], base[key]);

/** Only the fields that differ from what is saved; `null` when nothing in this group changed. */
export function relocationPatch(
  v: SettingsValues,
  base: SettingsValues,
): UpdateRelocationRequest | null {
  const patch: UpdateRelocationRequest = {};
  if (changed(v, base, "origin")) patch.origin = v.origin.trim();
  if (changed(v, base, "destination")) patch.destination = v.destination.trim();
  if (changed(v, base, "arrivalDate")) patch.arrivalDate = v.arrivalDate;
  if (changed(v, base, "arrivalTime"))
    patch.arrivalTime = v.arrivalTime === "" ? null : v.arrivalTime;
  if (changed(v, base, "monthlyBudget")) {
    patch.monthlyBudgetMinor =
      v.monthlyBudget.trim() === "" ? null : budgetMinor(v.monthlyBudget, v.currency);
  }
  if (changed(v, base, "homeLabel"))
    patch.homeLabel = v.homeLabel.trim() === "" ? null : v.homeLabel.trim();
  if (changed(v, base, "housingStatus")) patch.housingStatus = v.housingStatus;
  if (changed(v, base, "housingStatus") || changed(v, base, "housingBudget")) {
    patch.housingBudgetMinor =
      v.housingStatus === "SECURED" ? null : budgetMinor(v.housingBudget, v.currency);
    // Secured with nothing saved before and nothing typed: not a change.
    if (
      v.housingStatus === "SECURED" &&
      !changed(v, base, "housingStatus") &&
      base.housingBudget === ""
    ) {
      delete patch.housingBudgetMinor;
    }
  }
  if (changed(v, base, "transportPrefs")) patch.transportPrefs = [...v.transportPrefs];
  return Object.keys(patch).length === 0 ? null : patch;
}

export function profilePatch(v: SettingsValues, base: SettingsValues): UpdateMeRequest | null {
  const patch: UpdateMeRequest = {};
  if (changed(v, base, "displayName")) {
    patch.displayName = v.displayName.trim() === "" ? null : v.displayName.trim();
  }
  if (changed(v, base, "locale")) patch.locale = v.locale;
  if (changed(v, base, "currency")) patch.currency = v.currency;
  if (changed(v, base, "units")) patch.units = v.units;
  if (changed(v, base, "analyticsConsent")) {
    patch.analyticsConsent = v.analyticsConsent ? "granted" : "denied";
  }
  return Object.keys(patch).length === 0 ? null : patch;
}

/** Does saving this patch change the plan? */
export function touchesPlan(patch: UpdateRelocationRequest | null): boolean {
  if (patch === null) return false;
  return ["arrivalDate", "arrivalTime", "housingStatus", "destination", "transportPrefs"].some(
    (key) => key in patch,
  );
}

/** Field names in a 422 body mapped to form fields. */
export const SERVER_FIELD: Record<string, keyof SettingsValues> = {
  origin: "origin",
  destination: "destination",
  arrivalDate: "arrivalDate",
  arrivalTime: "arrivalTime",
  monthlyBudgetMinor: "monthlyBudget",
  housingBudgetMinor: "housingBudget",
  housingStatus: "housingStatus",
  transportPrefs: "transportPrefs",
  homeLabel: "homeLabel",
  displayName: "displayName",
  currency: "currency",
};
