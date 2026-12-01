import { ApiClientError } from "@slj/api-client";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

export function useDashboard() {
  return useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.dashboard() });
}

/** True when the API refuses the dashboard because the user has not onboarded yet. */
export function isOnboardingRequired(error: unknown): boolean {
  return error instanceof ApiClientError && error.code === "ONBOARDING_REQUIRED";
}
