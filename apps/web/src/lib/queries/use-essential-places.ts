import type { PlaceCategoryDto } from "@slj/contracts";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

/** Nearby essentials for one category. `null` turns the query off (the saved view). */
export function useEssentialPlaces(category: PlaceCategoryDto | null) {
  return useQuery({
    queryKey: queryKeys.essentialPlaces(category ?? "NONE"),
    queryFn: () => api.essentialPlaces(category!),
    enabled: category !== null,
    staleTime: 10 * 60 * 1000,
  });
}
