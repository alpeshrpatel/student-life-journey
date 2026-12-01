import { ApiClientError } from "@slj/api-client";
import type { CreateTaskRequestInput, TaskDto } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { invalidate } from "../query-keys.js";

export interface CreateTaskVars {
  body: CreateTaskRequestInput;
  /** One key per "Add task" attempt, so a retried request creates one task. */
  idempotencyKey: string;
}

export function useCreateTask() {
  const client = useQueryClient();
  return useMutation<TaskDto, ApiClientError, CreateTaskVars>({
    mutationFn: ({ body, idempotencyKey }) => api.createTask(body, { idempotencyKey }),
    onSettled: () => invalidate(client, "taskChanged"),
  });
}

/** True when the server refused the task because of the daily creation limit (429). */
export function isRateLimited(error: unknown): boolean {
  return error instanceof ApiClientError && error.status === 429;
}
