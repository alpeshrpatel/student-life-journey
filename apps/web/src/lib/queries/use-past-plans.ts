import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

export function usePastPlans() {
  return useQuery({ queryKey: queryKeys.pastPlans, queryFn: () => api.listPastPlans() });
}
