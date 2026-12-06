import type { ApiClientError } from "@slj/api-client";
import type { DashboardResponse, PlanResponse, TaskDto, TaskListResponse } from "@slj/contracts";
import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "../../ui/toast.js";
import { api } from "../api.js";
import { invalidate, queryKeys } from "../query-keys.js";

export interface SetTaskStatusVars {
  id: string;
  status: TaskDto["status"];
  title: string;
}

type Snapshot = [QueryKey, unknown][];

function withStatus(tasks: TaskDto[], id: string, status: TaskDto["status"]): TaskDto[] {
  return tasks.map((t) =>
    t.id === id
      ? { ...t, status, completedAt: status === "DONE" ? new Date().toISOString() : null }
      : t,
  );
}

/**
 * Completes, reopens or dismisses a task with an optimistic cache update (07 §2.3):
 * rolls back with a toast on failure, offers Undo after completing, then refetches.
 * Shared by the Dashboard, Tasks and Plan screens.
 */
export function useSetTaskStatus() {
  const client = useQueryClient();
  const toast = useToast();
  const { t } = useTranslation();

  const showDone = (vars: SetTaskStatusVars, message: string) => {
    toast.show({
      message,
      action: {
        label: t("taskStatus.undo"),
        onClick: () => {
          mutation.mutate({ ...vars, status: "OPEN" });
        },
      },
    });
  };

  const mutation = useMutation<TaskDto, ApiClientError, SetTaskStatusVars, Snapshot>({
    mutationFn: ({ id, status }) => api.updateTask(id, { status }),
    onMutate: async ({ id, status }) => {
      const prefixes: QueryKey[] = [["tasks"], queryKeys.dashboard, queryKeys.plan];
      await Promise.all(prefixes.map((queryKey) => client.cancelQueries({ queryKey })));
      const snapshot: Snapshot = prefixes.flatMap((queryKey) =>
        client.getQueriesData({ queryKey }),
      );

      client.setQueriesData<TaskListResponse>({ queryKey: ["tasks"] }, (old) =>
        old === undefined ? old : { tasks: withStatus(old.tasks, id, status) },
      );
      client.setQueryData<PlanResponse>(queryKeys.plan, (old) =>
        old === undefined ? old : { ...old, tasks: withStatus(old.tasks, id, status) },
      );
      if (status !== "OPEN") {
        client.setQueryData<DashboardResponse>(queryKeys.dashboard, (old) => {
          if (old === undefined) return old;
          const removed = old.topPriorities.some((p) => p.id === id);
          return {
            ...old,
            topPriorities: old.topPriorities.filter((p) => p.id !== id),
            nextAction: old.nextAction?.taskId === id ? null : old.nextAction,
            openTaskCount: removed ? Math.max(0, old.openTaskCount - 1) : old.openTaskCount,
            doneTaskCount: removed && status === "DONE" ? old.doneTaskCount + 1 : old.doneTaskCount,
          };
        });
      }
      return snapshot;
    },
    onError: (_error, _vars, snapshot) => {
      for (const [queryKey, data] of snapshot ?? []) client.setQueryData(queryKey, data);
      toast.show(t("taskStatus.failed"));
    },
    onSuccess: (_task, vars) => {
      if (vars.status === "DONE") showDone(vars, t("taskStatus.done"));
    },
    onSettled: async (_task, error, vars) => {
      // Refetch; when the new readiness score arrives within 3 seconds, say it in the toast.
      const refreshed = invalidate(client, "taskChanged");
      if (error !== null || vars.status !== "DONE") return refreshed;
      await Promise.race([refreshed, new Promise((resolve) => setTimeout(resolve, 3_000))]);
      // Only a refetched dashboard has the new score; a stale cached one would show an old number.
      const fresh = client.getQueryState(queryKeys.dashboard)?.isInvalidated === false;
      const score = client.getQueryData<DashboardResponse>(queryKeys.dashboard)?.readiness?.score;
      if (fresh && score !== undefined) showDone(vars, t("taskStatus.doneReadiness", { score }));
      return refreshed;
    },
  });
  return mutation;
}
