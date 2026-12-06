import type { ApiClientError } from "@slj/api-client";
import type { DataExport } from "@slj/contracts";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api.js";

export function useExportData() {
  return useMutation<DataExport, ApiClientError>({ mutationFn: () => api.exportMyData() });
}

/** What the person needs to be told about a failed privacy request. */
export type PrivacyProblem = "again" | "limit" | "failed";

export function privacyProblem(error: unknown): PrivacyProblem {
  const status = (error as { status?: number } | null)?.status;
  const details = (error as { details?: { reason?: string } } | null)?.details;
  if (status === 403 && details?.reason === "FRESH_SESSION_REQUIRED") return "again";
  if (status === 429) return "limit";
  return "failed";
}
