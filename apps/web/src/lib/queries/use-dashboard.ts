import { ApiClientError } from "@slj/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

export function useDashboard() {
  const client = useQueryClient();
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: async () => {
      const data = await api.dashboard();
      // The API rebuilt a plan made from older templates: task lists fetched alongside are stale.
      if (data.planRefreshed === true) {
        void client.invalidateQueries({ queryKey: ["tasks"] });
        void client.invalidateQueries({ queryKey: queryKeys.plan });
      }
      return data;
    },
  });
}

/** True when the API refuses the dashboard because the user has not onboarded yet. */
export function isOnboardingRequired(error: unknown): boolean {
  return error instanceof ApiClientError && error.code === "ONBOARDING_REQUIRED";
}
