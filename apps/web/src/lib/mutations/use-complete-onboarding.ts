import type { OnboardingRequestInput } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api } from "../api.js";

/** Saves the onboarding answers, refreshes `/me` and opens the dashboard. */
export function useCompleteOnboarding() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (body: OnboardingRequestInput) => api.completeOnboarding(body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      await navigate("/dashboard", { replace: true, state: { justOnboarded: true } });
    },
  });
}
