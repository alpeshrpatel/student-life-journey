import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

export function useSavedPlaces() {
  return useQuery({ queryKey: queryKeys.savedPlaces, queryFn: () => api.listSavedPlaces() });
}
