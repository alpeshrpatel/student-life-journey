import type { ApiClientError } from "@slj/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";

/** Deletes the account, then forgets everything this browser cached about it. */
export function useDeleteAccount() {
  const client = useQueryClient();
  return useMutation<void, ApiClientError>({
    mutationFn: () => api.deleteMyAccount(),
    onSuccess: () => {
      client.clear();
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("slj.")) localStorage.removeItem(key);
      }
    },
  });
}
