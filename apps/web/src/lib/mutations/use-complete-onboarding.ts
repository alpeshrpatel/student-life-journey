import { ApiClientError } from "@slj/api-client";
import type { MeResponse, OnboardingRequestInput, UpdateMeRequest } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { api } from "../api.js";
import { invalidate, queryKeys } from "../query-keys.js";

export interface CompleteOnboardingInput {
  body: OnboardingRequestInput;
  /** The destination's currency; saved to the profile when it differs. */
  currency: string;
  /** Optional name and email from the last step (no account is made). */
  name: string;
  email: string;
}

/** Saves the answers and the name/email, refreshes the app and opens the plan-ready screen. */
export function useCompleteOnboarding() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async ({ body, currency, name, email }: CompleteOnboardingInput) => {
      const relocation = await api.completeOnboarding(body);
      const profile = queryClient.getQueryData<MeResponse>(queryKeys.me)?.profile;
      const patch: UpdateMeRequest = {};
      if (profile?.currency !== currency) patch.currency = currency;
      if (name.trim() !== "") patch.displayName = name.trim();
      if (email.trim() !== "") patch.contactEmail = email.trim();
      if (Object.keys(patch).length > 0) await api.updateMe(patch);
      return relocation;
    },
    onSuccess: async () => {
      await invalidate(queryClient, "relocationChanged");
      await queryClient.invalidateQueries({ queryKey: queryKeys.me });
      await navigate("/welcome", { replace: true });
    },
  });
}

/** Which part of the start flow owns a field the server rejected (422), or null. */
export function serverIssueStage(error: unknown): "route" | "questions" | "you" | null {
  if (!(error instanceof ApiClientError) || error.status !== 422) return null;
  const issues = (error.details as { issues?: { path?: unknown }[] } | undefined)?.issues ?? [];
  for (const issue of issues) {
    const head = Array.isArray(issue.path) ? String(issue.path[0] ?? "") : "";
    if (head === "origin" || head === "destination") return "route";
    if (head === "arrivalDate" || head === "intake") return "questions";
    if (head !== "") return "you";
  }
  return null;
}
