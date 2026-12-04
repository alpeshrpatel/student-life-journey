import { ApiClientError } from "@slj/api-client";
import type {
  EvaluateHousingRequest,
  HousingOptionDto,
  UpdateHousingOptionRequest,
} from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { invalidate } from "../query-keys.js";

export interface SaveHousingOptionVars {
  label: string;
  request: EvaluateHousingRequest;
  /** One key per "Save option" attempt, so a retried request saves one option. */
  idempotencyKey: string;
}

export function useSaveHousingOption() {
  const client = useQueryClient();
  return useMutation<HousingOptionDto, ApiClientError, SaveHousingOptionVars>({
    mutationFn: ({ label, request, idempotencyKey }) =>
      api.saveHousingOption(
        { label, inputs: request.inputs, riskKeys: request.riskKeys, inputSource: "MANUAL" },
        { idempotencyKey },
      ),
    onSettled: () => invalidate(client, "housingOptionChanged"),
  });
}

export function useUpdateHousingOption() {
  const client = useQueryClient();
  return useMutation<
    HousingOptionDto,
    ApiClientError,
    { id: string; body: UpdateHousingOptionRequest }
  >({
    mutationFn: ({ id, body }) => api.updateHousingOption(id, body),
    onSettled: () => invalidate(client, "housingOptionChanged"),
  });
}

export function useArchiveHousingOption() {
  const client = useQueryClient();
  return useMutation<void, ApiClientError, string>({
    mutationFn: (id) => api.archiveHousingOption(id),
    onSettled: () => invalidate(client, "housingOptionChanged"),
  });
}

/** True when the server refused the save because ten options are already kept (409). */
export function isOptionLimit(error: unknown): boolean {
  return error instanceof ApiClientError && error.status === 409;
}
