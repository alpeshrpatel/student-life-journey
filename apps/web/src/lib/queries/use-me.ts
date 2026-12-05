import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

/** The signed-in person and their preferences; shares the session's cached `/me`. */
export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => api.me(), retry: false });
}
