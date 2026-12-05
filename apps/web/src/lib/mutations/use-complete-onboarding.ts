import { ApiClientError } from "@slj/api-client";
import type { MeResponse, OnboardingRequestInput } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import type { FieldPath } from "react-hook-form";
import type { OnboardingForm } from "../../screens/onboarding/onboarding-form.js";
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

/** Issue paths in a 422 body, mapped from the API's field names to the form's. */
const SERVER_FIELD: Record<string, FieldPath<OnboardingForm>> = {
  origin: "origin",
  destination: "destination",
  arrivalDate: "arrivalDate",
  arrivalTime: "arrivalTime",
  monthlyBudgetMinor: "monthlyBudget",
  housingBudgetMinor: "housingBudget",
  housingStatus: "housingStatus",
  transportPrefs: "transportPrefs",
};

export function serverIssueFields(error: unknown): FieldPath<OnboardingForm>[] {
  if (!(error instanceof ApiClientError) || error.status !== 422) return [];
  const issues = (error.details as { issues?: { path?: unknown }[] } | undefined)?.issues ?? [];
  const fields: FieldPath<OnboardingForm>[] = [];
  for (const issue of issues) {
    const head = Array.isArray(issue.path) ? String(issue.path[0] ?? "") : "";
    const field = SERVER_FIELD[head];
    if (field !== undefined) fields.push(field);
  }
  return fields;
}
