import { ApiClientError } from "@slj/api-client";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";

export const DASHBOARD_QUERY_KEY = ["dashboard"] as const;

export function useDashboard() {
  return useQuery({ queryKey: DASHBOARD_QUERY_KEY, queryFn: () => api.dashboard() });
}

/** True when the API refuses the dashboard because the user has not onboarded yet. */
export function isOnboardingRequired(error: unknown): boolean {
  return error instanceof ApiClientError && error.code === "ONBOARDING_REQUIRED";
}
