import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

/** The saved relocation answers, for the settings screen. */
export function useRelocation() {
  return useQuery({ queryKey: queryKeys.relocation, queryFn: () => api.getRelocation() });
}
