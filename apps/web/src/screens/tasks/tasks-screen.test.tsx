import { ApiClientError } from "@slj/api-client";
import type { DashboardResponse, MeResponse, TaskDto, TaskListResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import { ToastProvider } from "../../ui/toast.js";
import { aLegal, aProfile } from "../../test/profile.js";

const { me, dashboard, listTasks, createTask, updateTask } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  dashboard: vi.fn<() => Promise<DashboardResponse>>(),
  listTasks: vi.fn<() => Promise<TaskListResponse>>(),
  createTask:
    vi.fn<(body: { title: string }, opts?: { idempotencyKey?: string }) => Promise<TaskDto>>(),
  updateTask: vi.fn<(id: string, body: { status?: string }) => Promise<TaskDto>>(),
}));

vi.mock("../../lib/api.js", () => ({
  api: { me, dashboard, listTasks, createTask, updateTask },
}));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

let seq = 0;
const task = (overrides: Partial<TaskDto> = {}): TaskDto => {
  seq += 1;
  return {
    id: `t_${String(seq)}`,
    title: `Task ${String(seq)}`,
    reason: null,
    priority: "HIGH",
    phase: "BEFORE_ARRIVAL",
    dayIndex: null,
    category: "DAILY_LIVING",
    status: "OPEN",
    source: "BASELINE",
    estimateMinutes: null,
    dueDate: null,
    sortOrder: seq,
    templateKey: null,
    completedAt: null,
    ...overrides,
  };
};

const TASKS: TaskDto[] = [
  task({ title: "Find housing" }),
  task({ title: "Book airport transport" }),
  task({ title: "Get a SIM card", phase: "FIRST_24_HOURS" }),
  task({ title: "Buy groceries", phase: "FIRST_24_HOURS" }),
  task({ title: "Open a bank account", phase: "FIRST_7_DAYS", dayIndex: 2 }),
  task({ title: "Print the lease", status: "DONE", completedAt: "2026-11-01T10:00:00.000Z" }),
];

const DASHBOARD = {
  greetingName: "Alex",
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  daysUntilArrival: 12,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  currency: "USD",
  topPriorities: [],
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  openTaskCount: 5,
  doneTaskCount: 1,
  nextAction: null,
  readiness: null,
} satisfies DashboardResponse;

function renderTasks() {
  const router = createMemoryRouter(routes, { initialEntries: ["/tasks"] });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SessionProvider>
          <RouterProvider router={router} />
        </SessionProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
  return router;
}

const main = () => within(screen.getByRole("main"));
const ready = () => screen.findByText("5 open · 1 done");

describe("TasksScreen", () => {
  beforeEach(() => {
    for (const fn of [me, dashboard, listTasks, createTask, updateTask]) fn.mockReset();
    me.mockResolvedValue({
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
    dashboard.mockResolvedValue(DASHBOARD);
    listTasks.mockResolvedValue({ tasks: TASKS });
  });

  it("AC1: the focus phase is open and later phases are collapsed with counts", async () => {
    renderTasks();
    await ready();
    expect(screen.getByRole("heading", { level: 1, name: "Tasks" })).toBeInTheDocument();
    expect(
      main().getByRole("heading", { level: 2, name: /^Before arrival,\s?2$/ }),
    ).toBeInTheDocument();
    expect(main().getByRole("checkbox", { name: "Complete: Find housing" })).toBeInTheDocument();
    const show24 = main().getByRole("button", { name: "Show 2 tasks" });
    expect(show24).toHaveAttribute("aria-expanded", "false");
    expect(main().getByRole("button", { name: "Show 1 task" })).toBeInTheDocument();
    expect(main().queryByRole("checkbox", { name: "Complete: Get a SIM card" })).toBeNull();
    await userEvent.click(show24);
    expect(main().getByRole("checkbox", { name: "Complete: Get a SIM card" })).toBeInTheDocument();
  });

  it("AC2: adding a task posts once with an Idempotency-Key, closes the form and toasts", async () => {
    const created = task({ title: "Buy a desk lamp", source: "USER" });
    createTask.mockResolvedValue(created);
    renderTasks();
    await ready();
    const add = main().getByRole("button", { name: "Add task" });
    await userEvent.click(add);
    const input = main().getByRole("textbox", { name: "New task" });
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("placeholder", "What needs doing?");
    listTasks.mockResolvedValue({ tasks: [...TASKS, created] });
    await userEvent.type(input, "Buy a desk lamp");
    await userEvent.click(main().getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Task added")).toBeInTheDocument();
    expect(createTask).toHaveBeenCalledTimes(1);
    const [body, opts] = createTask.mock.calls[0] ?? [];
    expect(body).toEqual({ title: "Buy a desk lamp" });
    expect(opts?.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    expect(main().queryByRole("textbox", { name: "New task" })).toBeNull();
    expect(add).toHaveFocus();
    expect(
      await main().findByRole("checkbox", { name: "Complete: Buy a desk lamp" }),
    ).toBeInTheDocument();
  });

  it("AC3: reopening from Completed PATCHes OPEN and the row leaves the list", async () => {
    updateTask.mockResolvedValue({ ...TASKS[5], status: "OPEN" } as TaskDto);
    renderTasks();
    await ready();
    await userEvent.click(main().getByRole("radio", { name: "Completed" }));
    const reopen = main().getByRole("checkbox", { name: "Reopen: Print the lease" });
    listTasks.mockResolvedValue({
      tasks: TASKS.map((t) => (t.title === "Print the lease" ? { ...t, status: "OPEN" } : t)),
    });
    await userEvent.click(reopen);
    expect(updateTask).toHaveBeenCalledWith(TASKS[5]?.id, { status: "OPEN" });
    await waitFor(() => {
      expect(main().queryByRole("checkbox", { name: "Reopen: Print the lease" })).toBeNull();
    });
  });

  it("AC4: a two-character title shows a field error and sends nothing", async () => {
    renderTasks();
    await ready();
    await userEvent.click(main().getByRole("button", { name: "Add task" }));
    await userEvent.type(main().getByRole("textbox", { name: "New task" }), "ab");
    await userEvent.click(main().getByRole("button", { name: "Save" }));
    expect(await main().findByRole("alert")).toHaveTextContent("Use at least 3 characters.");
    expect(createTask).not.toHaveBeenCalled();
  });

  it("429 on create shows the limit message and keeps the text", async () => {
    createTask.mockRejectedValue(new ApiClientError(429, "RATE_LIMITED", "Too many"));
    renderTasks();
    await ready();
    await userEvent.click(main().getByRole("button", { name: "Add task" }));
    const input = main().getByRole("textbox", { name: "New task" });
    await userEvent.type(input, "One more errand");
    await userEvent.click(main().getByRole("button", { name: "Save" }));
    expect(
      await main().findByText("You've added a lot of tasks today. Try again tomorrow."),
    ).toBeInTheDocument();
    expect(input).toHaveValue("One more errand");
  });

  it("AC5: a failed list shows the error block and Try again refetches", async () => {
    listTasks.mockRejectedValueOnce(new ApiClientError(500, "INTERNAL", "boom"));
    renderTasks();
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't load your tasks.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await ready();
    expect(listTasks).toHaveBeenCalledTimes(2);
  });

  it("empty states per filter", async () => {
    listTasks.mockResolvedValue({ tasks: [] });
    renderTasks();
    expect(await screen.findByText("Nothing open — nice work.")).toBeInTheDocument();
    await userEvent.click(main().getByRole("radio", { name: "Completed" }));
    expect(main().getByText("No completed tasks yet.")).toBeInTheDocument();
  });

  it("AC6: no axe violations and group headers are h2", async () => {
    renderTasks();
    await ready();
    expect(main().getAllByRole("heading", { level: 2 }).length).toBeGreaterThanOrEqual(3);
    await expectNoAxeViolations(screen.getByRole("main"));
  });

  it("?category= narrows the groups to one category and the chip clears it", async () => {
    listTasks.mockResolvedValue({
      tasks: [
        task({ title: "Find housing", category: "HOUSING" }),
        task({ title: "Buy groceries", category: "FOOD" }),
      ],
    });
    const router = createMemoryRouter(routes, { initialEntries: ["/tasks?category=HOUSING"] });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <SessionProvider>
            <RouterProvider router={router} />
          </SessionProvider>
        </ToastProvider>
      </QueryClientProvider>,
    );
    await screen.findByRole("main");
    expect(await main().findByText("Showing Housing")).toBeInTheDocument();
    expect(main().getByRole("checkbox", { name: "Complete: Find housing" })).toBeInTheDocument();
    expect(main().queryByRole("checkbox", { name: "Complete: Buy groceries" })).toBeNull();
    await userEvent.click(main().getByRole("button", { name: "Clear the Housing filter" }));
    expect(
      await main().findByRole("checkbox", { name: "Complete: Buy groceries" }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe("");
  });

  it("the category chips and the Must-dos switch filter the list", async () => {
    listTasks.mockResolvedValue({
      tasks: [
        task({ title: "Find housing", category: "HOUSING", priority: "CRITICAL" }),
        task({ title: "Buy groceries", category: "FOOD", priority: "MEDIUM" }),
        task({ title: "Pick a phone plan", category: "CONNECTIVITY", priority: "HIGH" }),
      ],
    });
    renderTasks();
    await screen.findByRole("main");
    await main().findByRole("checkbox", { name: "Complete: Buy groceries" });
    const chips = main().getByRole("radiogroup", { name: "Category" });
    await userEvent.click(within(chips).getByRole("radio", { name: /^Food/ }));
    expect(main().queryByRole("checkbox", { name: "Complete: Find housing" })).toBeNull();
    expect(main().getByRole("checkbox", { name: "Complete: Buy groceries" })).toBeInTheDocument();
    await userEvent.click(within(chips).getByRole("radio", { name: /^All/ }));
    await userEvent.click(main().getByRole("checkbox", { name: "Must-dos only" }));
    expect(main().queryByRole("checkbox", { name: "Complete: Buy groceries" })).toBeNull();
    expect(main().getByRole("checkbox", { name: "Complete: Find housing" })).toBeInTheDocument();
    expect(
      main().getByRole("checkbox", { name: "Complete: Pick a phone plan" }),
    ).toBeInTheDocument();
  });
});
