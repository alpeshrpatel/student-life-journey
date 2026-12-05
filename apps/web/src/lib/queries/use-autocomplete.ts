import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

export const AUTOCOMPLETE_MIN_CHARS = 3;

/** City suggestions for what is typed. Starts at three characters; a failure is just "no suggestions". */
export function useAutocomplete(q: string) {
  const text = q.trim();
  return useQuery({
    queryKey: queryKeys.autocomplete(text.toLowerCase()),
    queryFn: () => api.autocompleteCity(text),
    enabled: text.length >= AUTOCOMPLETE_MIN_CHARS,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}
