import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

/** The mover's saved places to compare, each judged against today's budget. */
export function useHousingOptions() {
  return useQuery({ queryKey: queryKeys.housingOptions, queryFn: () => api.listHousingOptions() });
}
