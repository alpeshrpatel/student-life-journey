import type { UnitOfWork } from "../../shared/unit-of-work.js";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  /** A guest account made on first visit (no sign-in). */
  isGuest?: boolean;
}

export interface ResolvedSession {
  userId: string;
  sessionId: string;
  /** When this sign-in session began (ms); used to ask for a fresh sign-in before sensitive actions. */
  sessionCreatedAt: number;
  /** When the account was made (ms). */
  userCreatedAt: number;
  user: SessionUser;
}

/** Answers "who is calling?" for a request. Seam for swapping the auth provider (ADR-0005). */
export interface SessionResolver {
  resolve(headers: Headers): Promise<ResolvedSession | null>;
}

/** Per-user settings (06 §2 `profile`). */
export interface Profile {
  displayName: string | null;
  contactEmail: string | null;
  locale: "en" | "es" | "zh-Hans";
  currency: string;
  units: "metric" | "imperial";
  analyticsConsent: "unset" | "granted" | "denied";
  ageConfirmedAt: number | null;
  termsVersion: string | null;
  privacyVersion: string | null;
}

export const DEFAULT_PROFILE: Profile = {
  displayName: null,
  contactEmail: null,
  locale: "en",
  currency: "USD",
  units: "metric",
  analyticsConsent: "unset",
  ageConfirmedAt: null,
  termsVersion: null,
  privacyVersion: null,
};

export interface ProfileRepository {
  /** Returns the defaults when no row exists; never writes. */
  get(userId: string): Promise<Profile>;
  /** The profile and whether onboarding is complete, in one database call. */
  getWithOnboarded(userId: string): Promise<{ profile: Profile; onboarded: boolean }>;
  stageUpsert(uow: UnitOfWork, userId: string, profile: Profile, now: number): void;
}
