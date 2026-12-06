import { ApiClientError } from "@slj/api-client";
import type { PlanResponse } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "../../ui/toast.js";
import { api } from "../api.js";
import { invalidate, queryKeys } from "../query-keys.js";

/** Rebuilds the plan from the saved details. A daily limit shows its own message. */
export function useRegeneratePlan() {
  const client = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation("plan");
  return useMutation<PlanResponse, ApiClientError>({
    mutationFn: () => api.regeneratePlan(),
    onSuccess: (plan) => {
      client.setQueryData(queryKeys.plan, plan);
      void invalidate(client, "planRegenerated");
      toast.show(t("regenerate.done"));
    },
    onError: (error) => {
      toast.show(
        error instanceof ApiClientError && error.status === 429
          ? t("regenerate.limit")
          : t("regenerate.failed"),
      );
    },
  });
}
