import { ApiClientError } from "@slj/api-client";
import type { RelocationResponse, UpdateRelocationRequest } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { invalidate } from "../query-keys.js";

export function useUpdateRelocation() {
  const client = useQueryClient();
  return useMutation<RelocationResponse, ApiClientError, UpdateRelocationRequest>({
    mutationFn: (body) => api.updateRelocation(body),
    onSettled: () => invalidate(client, "relocationChanged"),
  });
}

/** The first path segment of each issue in a 422 body (empty for any other error). */
export function issueHeads(error: unknown): string[] {
  if (!(error instanceof ApiClientError) || error.status !== 422) return [];
  const issues = (error.details as { issues?: { path?: unknown }[] } | undefined)?.issues ?? [];
  return issues.map((issue) => (Array.isArray(issue.path) ? String(issue.path[0] ?? "") : ""));
}
