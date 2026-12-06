import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

/** Flag names served by `GET /api/v1/config` (mirrors `apps/api/src/config/flags.ts`). */
export const FLAG_KEYS = [
  "aiEnabled",
  "conciergeEnabled",
  "listingPasteEnabled",
  "placesLiveEnabled",
  "signupsOpen",
  "readinessEnabled",
  "pushEnabled",
] as const;
export type FlagKey = (typeof FLAG_KEYS)[number];

/** While loading or on error: every flag off except sign-ups (a failure never turns a risky feature on). */
export const SAFE_FLAGS: Record<FlagKey, boolean> = {
  aiEnabled: false,
  conciergeEnabled: false,
  listingPasteEnabled: false,
  placesLiveEnabled: false,
  signupsOpen: true,
  readinessEnabled: false,
  pushEnabled: false,
};

const SAFE_LEGAL = { privacyVersion: "", termsVersion: "" };

export interface ConfigState {
  flags: Record<FlagKey, boolean>;
  legal: { privacyVersion: string; termsVersion: string };
  minClientVersion: string;
  /** Ways to save a plan to an account that are switched on. */
  signIn: { google: boolean };
  isLoading: boolean;
}

export function useConfig(): ConfigState {
  const query = useQuery({
    queryKey: queryKeys.config,
    queryFn: () => api.config(),
    staleTime: 10 * 60_000,
  });
  if (query.data === undefined) {
    return {
      flags: SAFE_FLAGS,
      legal: SAFE_LEGAL,
      minClientVersion: "0.0.0",
      signIn: { google: false },
      isLoading: query.isPending,
    };
  }
  const flags = { ...SAFE_FLAGS };
  for (const key of FLAG_KEYS) {
    const value = query.data.flags[key];
    if (value !== undefined) flags[key] = value;
  }
  return {
    flags,
    legal: query.data.legal,
    minClientVersion: query.data.minClientVersion,
    signIn: query.data.signIn,
    isLoading: false,
  };
}
