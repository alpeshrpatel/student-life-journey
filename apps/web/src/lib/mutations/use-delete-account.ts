import type { ApiClientError } from "@slj/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { clearPersistedCache } from "../offline/persist.js";

/** Deletes the account, then forgets everything this browser cached about it. */
export function useDeleteAccount() {
  const client = useQueryClient();
  return useMutation<void, ApiClientError>({
    mutationFn: () => api.deleteMyAccount(),
    onSuccess: async () => {
      await clearPersistedCache();
      client.clear();
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("slj.")) localStorage.removeItem(key);
      }
    },
  });
}
