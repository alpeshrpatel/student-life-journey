import type { MeResponse, OnboardingRequestInput } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api } from "../api.js";
import { invalidate, queryKeys } from "../query-keys.js";

export interface CompleteOnboardingInput {
  body: OnboardingRequestInput;
  /** The currency the amounts were typed in; saved to the profile when it differs. */
  currency: string;
}

/** Saves the onboarding answers (and the currency), refreshes the app and opens the dashboard. */
export function useCompleteOnboarding() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async ({ body, currency }: CompleteOnboardingInput) => {
      const relocation = await api.completeOnboarding(body);
      const current = queryClient.getQueryData<MeResponse>(queryKeys.me)?.profile.currency;
      if (current !== undefined && current !== currency) await api.updateMe({ currency });
      return relocation;
    },
    onSuccess: async () => {
      await invalidate(queryClient, "relocationChanged");
      await navigate("/dashboard", { replace: true, state: { justOnboarded: true } });
    },
  });
}
