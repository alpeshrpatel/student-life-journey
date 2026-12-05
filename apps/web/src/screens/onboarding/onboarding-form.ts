import type { Intake, OnboardingRequestInput } from "@slj/contracts";
import { z } from "zod";
import {
  DESTINATIONS,
  type CountryCode,
  type Destination,
  destinationByCode,
  placeText,
} from "./destinations.js";

/** The three stages of the start flow; the questions stage has five questions. */
export type Stage = "route" | "questions" | "you";

export const QUESTIONS = ["purpose", "work", "companions", "takeoff", "fund"] as const;
export type QuestionKey = (typeof QUESTIONS)[number];
export type Answers = { [K in QuestionKey]?: Intake[K] };

/** Option values per question, in the order they are shown (labels live in onboarding.json). */
export const OPTIONS = {
  purpose: ["STUDY", "WORK", "FAMILY", "BUSINESS", "FRESH_START"],
  work: ["OFFER", "JOB_HUNTING", "STARTING_BUSINESS", "STUDENT", "NOT_WORKING"],
  companions: ["SOLO", "PARTNER", "FAMILY", "FRIENDS"],
  takeoff: ["UNDER_1_MONTH", "1_3_MONTHS", "3_6_MONTHS", "6_PLUS_MONTHS", "KNOWN_DATE"],
  fund: ["UNDER_5K", "5K_15K", "15K_50K", "50K_PLUS", "NOT_SURE"],
} as const satisfies { [K in QuestionKey]: readonly Intake[K][] };

/** Everything the flow holds before it is sent. Kept in sessionStorage between steps. */
export interface StartState {
  stage: Stage;
  /** 0–4 while on the questions stage. */
  question: number;
  /** Which end of the move a tile click fills. */
  editing: "from" | "to";
  originCode: CountryCode | null;
  destCode: CountryCode | null;
  /** Chosen city name, or null for "Not decided yet". */
  city: string | null;
  /** A destination outside the twelve tiles, typed by hand ("Somewhere else"). */
  otherPlace: string;
  /** An origin outside the twelve tiles, typed by hand. */
  otherOrigin: string;
  answers: Answers;
  /** YYYY-MM-DD when "I know my date" is chosen. */
  arrivalDate: string;
  housingStatus: "SEARCHING" | "SECURED";
  name: string;
  email: string;
  ageConfirmed: boolean;
  analyticsConsent: boolean;
}

export const INITIAL_STATE: StartState = {
  stage: "route",
  question: 0,
  editing: "from",
  originCode: null,
  destCode: null,
  city: null,
  otherPlace: "",
  otherOrigin: "",
  answers: {},
  arrivalDate: "",
  housingStatus: "SEARCHING",
  name: "",
  email: "",
  ageConfirmed: false,
  analyticsConsent: false,
};

export const origin = (s: StartState): Destination | undefined => destinationByCode(s.originCode);
export const destination = (s: StartState): Destination | undefined =>
  destinationByCode(s.destCode);

/** The saved destination text, or "" while it is not chosen. */
export function destinationText(s: StartState): string {
  const country = destination(s);
  if (country !== undefined) return placeText(country, s.city);
  return s.otherPlace.trim();
}

/** The saved origin text, or "" while it is not chosen. */
export function originText(s: StartState): string {
  return origin(s)?.name ?? s.otherOrigin.trim();
}

/** Step 1 is done when both ends are known. */
export function routeComplete(s: StartState): boolean {
  return originText(s).length >= 2 && destinationText(s).length >= 2;
}

export function questionsComplete(s: StartState): boolean {
  return (
    QUESTIONS.every((key) => s.answers[key] !== undefined) &&
    (s.answers.takeoff !== "KNOWN_DATE" || isIsoDate(s.arrivalDate))
  );
}

const isIsoDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** Days from today used when only "When do you take off?" is known (a middle point of the range). */
export const TAKEOFF_DAYS = {
  UNDER_1_MONTH: 21,
  "1_3_MONTHS": 60,
  "3_6_MONTHS": 135,
  "6_PLUS_MONTHS": 240,
} as const;

/** `today` plus `days`, as YYYY-MM-DD in UTC (the plan only needs the calendar day). */
export function addDaysIso(today: string, days: number): string {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The arrival date to send and whether it was worked out rather than typed. */
export function arrivalFor(s: StartState, today: string): { date: string; estimated: boolean } {
  const takeoff = s.answers.takeoff;
  if (takeoff === "KNOWN_DATE" && isIsoDate(s.arrivalDate)) {
    return { date: s.arrivalDate, estimated: false };
  }
  const days = takeoff === undefined || takeoff === "KNOWN_DATE" ? 60 : TAKEOFF_DAYS[takeoff];
  return { date: addDaysIso(today, days), estimated: true };
}

/** The plan's currency: the destination country's, else the profile's. */
export function currencyFor(s: StartState, fallback: string): string {
  return destination(s)?.currency ?? fallback;
}

const EmailSchema = z.string().trim().email().max(254);

/** "" (no email) or a valid address. */
export function emailIssue(email: string): "invalid" | null {
  return email.trim() === "" || EmailSchema.safeParse(email).success ? null : "invalid";
}

export interface LegalVersions {
  termsVersion: string;
  privacyVersion: string;
}

/** The onboarding request. The housing budget is asked later on the Housing screen. */
export function toRequest(
  s: StartState,
  legal: LegalVersions,
  today: string,
): OnboardingRequestInput {
  const arrival = arrivalFor(s, today);
  const a = s.answers;
  return {
    origin: originText(s),
    destination: destinationText(s),
    arrivalDate: arrival.date,
    arrivalTime: null,
    monthlyBudgetMinor: null,
    housingStatus: s.housingStatus,
    housingBudgetMinor: null,
    transportPrefs: ["PUBLIC_TRANSIT"],
    ageConfirmed: s.ageConfirmed,
    analyticsConsent: s.analyticsConsent ? "granted" : "denied",
    acceptedTermsVersion: legal.termsVersion,
    acceptedPrivacyVersion: legal.privacyVersion,
    intake: {
      purpose: a.purpose ?? "FRESH_START",
      work: a.work ?? "NOT_WORKING",
      companions: a.companions ?? "SOLO",
      takeoff: a.takeoff ?? "1_3_MONTHS",
      fund: a.fund ?? "NOT_SURE",
      arrivalEstimated: arrival.estimated,
    },
  };
}

export const DRAFT_KEY = "slj.start.draft.v1";

const CODES = DESTINATIONS.map((d) => d.code) as [CountryCode, ...CountryCode[]];
const DraftSchema = z.object({
  stage: z.enum(["route", "questions", "you"]),
  question: z.number().int().min(0).max(4),
  editing: z.enum(["from", "to"]),
  originCode: z.enum(CODES).nullable(),
  destCode: z.enum(CODES).nullable(),
  city: z.string().max(120).nullable(),
  otherPlace: z.string().max(120),
  otherOrigin: z.string().max(120),
  answers: z.record(z.string(), z.string()),
  arrivalDate: z.string().max(10),
  housingStatus: z.enum(["SEARCHING", "SECURED"]),
  name: z.string().max(60),
  email: z.string().max(254),
  ageConfirmed: z.boolean(),
  analyticsConsent: z.boolean(),
});

/** Answers survive a visit to the Terms or Privacy page in the same tab (sessionStorage only). */
export function loadDraft(): StartState | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (raw === null) return null;
    const parsed = DraftSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const answers: Answers = {};
    for (const key of QUESTIONS) {
      const value = parsed.data.answers[key];
      if ((OPTIONS[key] as readonly string[]).includes(value ?? "")) {
        Object.assign(answers, { [key]: value });
      }
    }
    return { ...parsed.data, answers };
  } catch {
    return null;
  }
}

export function saveDraft(state: StartState): void {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode); the flow simply works without a draft.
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
export function linkPrefill(search: string): { destination?: string; origin?: string } {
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

/** Matches a typed place to a tile country and, when it names one, a city. */
export function matchPlace(text: string): { code: CountryCode; city: string | null } | null {
  const lower = text.toLowerCase();
  for (const d of DESTINATIONS) {
    const city = d.cities.find((c) => lower.split(",")[0]?.trim() === c.name.toLowerCase());
    if (city !== undefined) return { code: d.code, city: city.name };
    if (lower.trim() === d.name.toLowerCase()) return { code: d.code, city: null };
  }
  return null;
}

/** The state a deep link starts from: matched tiles where possible, else the typed place. */
export function stateFromLink(search: string): StartState {
  const link = linkPrefill(search);
  const state: StartState = { ...INITIAL_STATE };
  if (link.origin !== undefined) {
    const from = matchPlace(link.origin);
    if (from === null) state.otherOrigin = link.origin;
    else state.originCode = from.code;
  }
  if (link.destination !== undefined) {
    const to = matchPlace(link.destination);
    if (to === null) state.otherPlace = link.destination;
    else {
      state.destCode = to.code;
      state.city = to.city;
    }
  }
  state.editing = originText(state) === "" ? "from" : "to";
  return state;
}
