import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

export function usePlan() {
  return useQuery({ queryKey: queryKeys.plan, queryFn: () => api.getPlan() });
}
