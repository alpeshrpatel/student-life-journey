import { useQuery } from "@tanstack/react-query";
import { api } from "../api.js";
import { queryKeys } from "../query-keys.js";

/** Every task (all statuses) in one request; screens filter in memory. */
export function useTasks() {
  return useQuery({ queryKey: queryKeys.tasks(), queryFn: () => api.listTasks() });
}
