import type { ApiClientError } from "@slj/api-client";
import type { MeResponse, UpdateMeRequest } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { invalidate } from "../query-keys.js";

export function useUpdateMe() {
  const client = useQueryClient();
  return useMutation<MeResponse, ApiClientError, UpdateMeRequest>({
    mutationFn: (body) => api.updateMe(body),
    onSettled: () => invalidate(client, "profileChanged"),
  });
}
