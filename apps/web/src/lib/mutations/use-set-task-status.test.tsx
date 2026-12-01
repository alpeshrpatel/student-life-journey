import { ApiClientError } from "@slj/api-client";
import type { DashboardResponse, TaskDto, TaskListResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "../../i18n/index.js";
import { ToastProvider, ToastViewport } from "../../ui/toast.js";
import { queryKeys } from "../query-keys.js";
import { useSetTaskStatus } from "./use-set-task-status.js";

const { updateTask } = vi.hoisted(() => ({
  updateTask: vi.fn<(id: string, body: { status?: string }) => Promise<TaskDto>>(),
}));
vi.mock("../api.js", () => ({ api: { updateTask } }));

const task = (id: string, status: TaskDto["status"] = "OPEN"): TaskDto => ({
  id,
  title: `Task ${id}`,
  reason: null,
  priority: "HIGH",
  phase: "BEFORE_ARRIVAL",
  dayIndex: null,
  category: "DAILY_LIVING",
  status,
  source: "BASELINE",
  estimateMinutes: null,
  dueDate: null,
  sortOrder: 1,
  completedAt: null,
});

const DASHBOARD = {
  topPriorities: [
    {
      id: "a",
      key: "k.a",
      title: "Task a",
      reason: "",
      priority: "HIGH",
      category: "DAILY_LIVING",
      estimateMinutes: null,
    },
    {
      id: "b",
      key: "k.b",
      title: "Task b",
      reason: "",
      priority: "HIGH",
      category: "DAILY_LIVING",
      estimateMinutes: null,
    },
  ],
  nextAction: { taskId: "a", title: "Task a", reason: null, screen: "tasks" },
  openTaskCount: 2,
  doneTaskCount: 0,
} as unknown as DashboardResponse;

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(queryKeys.dashboard, DASHBOARD);
  client.setQueryData<TaskListResponse>(queryKeys.tasks("OPEN"), { tasks: [task("a"), task("b")] });
  const invalidateSpy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <ToastProvider>
        {children}
        <ToastViewport />
      </ToastProvider>
    </QueryClientProvider>
  );
  const hook = renderHook(() => useSetTaskStatus(), { wrapper });
  return { client, hook, invalidateSpy };
}

describe("useSetTaskStatus", () => {
  beforeEach(() => {
    updateTask.mockReset();
  });

  it("updates the caches optimistically before the server answers", async () => {
    updateTask.mockReturnValue(new Promise<TaskDto>(() => undefined));
    const { client, hook } = setup();
    act(() => {
      hook.result.current.mutate({ id: "a", status: "DONE", title: "Task a" });
    });
    await waitFor(() => {
      const dash = client.getQueryData<DashboardResponse>(queryKeys.dashboard);
      expect(dash?.topPriorities.map((p) => p.id)).toEqual(["b"]);
    });
    const dash = client.getQueryData<DashboardResponse>(queryKeys.dashboard);
    expect(dash).toMatchObject({ nextAction: null, openTaskCount: 1, doneTaskCount: 1 });
    const list = client.getQueryData<TaskListResponse>(queryKeys.tasks("OPEN"));
    expect(list?.tasks.find((t) => t.id === "a")?.status).toBe("DONE");
    expect(updateTask).toHaveBeenCalledWith("a", { status: "DONE" });
  });

  it("rolls back and toasts when the server refuses", async () => {
    updateTask.mockRejectedValue(new ApiClientError(500, "INTERNAL", "boom"));
    const { client, hook } = setup();
    act(() => {
      hook.result.current.mutate({ id: "a", status: "DONE", title: "Task a" });
    });
    expect(await screen.findByText("That didn't save. Try again.")).toBeInTheDocument();
    expect(client.getQueryData(queryKeys.dashboard)).toEqual(DASHBOARD);
    const list = client.getQueryData<TaskListResponse>(queryKeys.tasks("OPEN"));
    expect(list?.tasks.map((t) => t.status)).toEqual(["OPEN", "OPEN"]);
  });

  it("invalidates tasks, dashboard and plan when settled, and offers Undo", async () => {
    updateTask.mockResolvedValue(task("a", "DONE"));
    const { hook, invalidateSpy } = setup();
    act(() => {
      hook.result.current.mutate({ id: "a", status: "DONE", title: "Task a" });
    });
    expect(await screen.findByRole("button", { name: "Undo" })).toBeInTheDocument();
    await waitFor(() => {
      const keys = invalidateSpy.mock.calls.map(([filters]) => filters?.queryKey);
      expect(keys).toEqual(expect.arrayContaining([["tasks"], ["dashboard"], ["plan"]]));
    });
  });
});
