import { ApiClientError } from "@slj/api-client";
import type { DashboardResponse, MeResponse, PlanResponse, TaskDto } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import { aLegal, aProfile } from "../../test/profile.js";
import { ToastProvider } from "../../ui/toast.js";

const { me, dashboard, getPlan, regeneratePlan, updateTask } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  dashboard: vi.fn<() => Promise<DashboardResponse>>(),
  getPlan: vi.fn<() => Promise<PlanResponse>>(),
  regeneratePlan: vi.fn<() => Promise<PlanResponse>>(),
  updateTask: vi.fn<(id: string, body: { status?: string }) => Promise<TaskDto>>(),
}));
vi.mock("../../lib/api.js", () => ({
  api: { me, dashboard, getPlan, regeneratePlan, updateTask },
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

const PLAN: PlanResponse = {
  version: 2,
  summary: "Land, settle in, then build routines.",
  enhanced: false,
  generatedAt: "2026-11-01T10:00:00.000Z",
  lateArrival: false,
  journeyPhase: "PRE_ARRIVAL",
  currentDayIndex: null,
  tasks: [
    task({ title: "Find housing" }),
    task({
      title: "Book airport transport",
      status: "DONE",
      completedAt: "2026-11-02T10:00:00.000Z",
    }),
    task({ title: "Get a SIM card", phase: "FIRST_24_HOURS" }),
    task({ title: "Buy groceries", phase: "FIRST_24_HOURS" }),
    task({ title: "Open a bank account", phase: "FIRST_7_DAYS", dayIndex: 2 }),
    task({ title: "Find a gym", phase: "FIRST_7_DAYS", dayIndex: null }),
    task({ title: "Review your budget", phase: "ONGOING" }),
  ],
};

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

function renderPlan(path = "/plan") {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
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
const ready = () => screen.findByText("Land, settle in, then build routines.");

describe("PlanScreen (S-R1-074)", () => {
  beforeEach(() => {
    for (const fn of [me, dashboard, getPlan, regeneratePlan, updateTask]) fn.mockReset();
    me.mockResolvedValue({
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
    dashboard.mockResolvedValue(DASHBOARD);
    getPlan.mockResolvedValue(PLAN);
  });

  it("AC1: opens on the Before tab for a pre-arrival journey; ArrowRight moves to 24 hours", async () => {
    renderPlan();
    await ready();
    expect(screen.getByRole("tab", { name: "Before" })).toHaveAttribute("aria-selected", "true");
    expect(main().getByText("1 of 2 done · tap a task to see why it matters")).toBeInTheDocument();
    screen.getByRole("tab", { name: "Before" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "24 hours" })).toHaveAttribute("aria-selected", "true");
    expect(main().getByRole("checkbox", { name: "Complete: Get a SIM card" })).toBeInTheDocument();
    expect(main().getByText("0 of 2 checked")).toBeInTheDocument();
  });

  it("AC2: a late arrival shows the first-night note with the time", async () => {
    getPlan.mockResolvedValue({ ...PLAN, lateArrival: true });
    renderPlan("/plan?phase=day");
    expect(
      await screen.findByText("You land late (15:40). We've added a first-night plan."),
    ).toBeInTheDocument();
  });

  it("shows the daylight note when the arrival is not late", async () => {
    renderPlan("/plan?phase=day");
    expect(
      await screen.findByText(
        "Daylight arrival (15:40). Save your home address offline before you fly.",
      ),
    ).toBeInTheDocument();
  });

  it("AC3: the 7-day panel lists seven days, marks today and keeps unplaced tasks under Any day", async () => {
    getPlan.mockResolvedValue({ ...PLAN, journeyPhase: "FIRST_WEEK", currentDayIndex: 2 });
    renderPlan();
    await ready();
    const headings = main()
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(headings).toEqual([
      "Day 1 · Survive",
      "Day 2 · HomeToday",
      "Day 3 · Food",
      "Day 4 · Mobility",
      "Day 5 · Money",
      "Day 6 · Neighbourhood",
      "Day 7 · Life",
      "Any day",
    ]);
    expect(
      main().getByRole("checkbox", { name: "Complete: Open a bank account" }),
    ).toBeInTheDocument();
    expect(main().getByRole("checkbox", { name: "Complete: Find a gym" })).toBeInTheDocument();
  });

  it("AC4: Regenerate posts once, shows Regenerating…, then the toast", async () => {
    let resolve: (plan: PlanResponse) => void = () => undefined;
    regeneratePlan.mockReturnValue(new Promise((r) => (resolve = r)));
    renderPlan();
    await ready();
    await userEvent.click(main().getByRole("button", { name: "Regenerate" }));
    const busy = await main().findByRole("button", { name: "Regenerating…" });
    expect(busy).toBeDisabled();
    expect(regeneratePlan).toHaveBeenCalledTimes(1);
    // The refetch after a rebuild reads the new version too.
    getPlan.mockResolvedValue({ ...PLAN, version: 3 });
    act(() => {
      resolve({ ...PLAN, version: 3 });
    });
    expect(await screen.findByText("Plan updated from your latest details.")).toBeInTheDocument();
    expect(await screen.findByText("Summary · v3")).toBeInTheDocument();
  });

  it("AC5: a 429 shows the limit message and keeps the plan", async () => {
    regeneratePlan.mockRejectedValue(
      new ApiClientError(429, "RATE_LIMITED", "Too many", "req_1", undefined),
    );
    renderPlan();
    await ready();
    await userEvent.click(main().getByRole("button", { name: "Regenerate" }));
    expect(
      await screen.findByText(/You've refreshed the plan a few times today/),
    ).toBeInTheDocument();
    expect(screen.getByText("Summary · v2")).toBeInTheDocument();
  });

  it("AC6: says when the summary was written with AI, and only then", async () => {
    getPlan.mockResolvedValue({ ...PLAN, enhanced: true });
    renderPlan();
    expect(await screen.findByText(/Written with AI from your details/)).toBeInTheDocument();
  });

  it("does not claim AI when the plan is not enhanced", async () => {
    renderPlan();
    await ready();
    expect(screen.queryByText(/Written with AI/)).toBeNull();
  });

  it("checking a task sends a PATCH", async () => {
    updateTask.mockResolvedValue(PLAN.tasks[0]!);
    renderPlan();
    await ready();
    await userEvent.click(main().getByRole("checkbox", { name: "Complete: Find housing" }));
    await waitFor(() =>
      expect(updateTask).toHaveBeenCalledWith(PLAN.tasks[0]?.id, { status: "DONE" }),
    );
  });

  it("shows an empty line for a phase with no tasks", async () => {
    getPlan.mockResolvedValue({ ...PLAN, tasks: PLAN.tasks.filter((t) => t.phase !== "ONGOING") });
    renderPlan("/plan?phase=ongoing");
    expect(await screen.findByText("Nothing here yet.")).toBeInTheDocument();
  });

  it("shows the error state with Try again", async () => {
    getPlan.mockRejectedValueOnce(new ApiClientError(500, "INTERNAL", "boom", "req_2", undefined));
    renderPlan();
    expect(await screen.findByText("We couldn't load your plan.")).toBeInTheDocument();
    getPlan.mockResolvedValue(PLAN);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await ready();
  });

  it("AC7: every phase passes axe and the tabs have the tab roles", async () => {
    getPlan.mockResolvedValue({ ...PLAN, journeyPhase: "FIRST_WEEK", currentDayIndex: 2 });
    renderPlan();
    await ready();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "plan-tab-week");
    for (const name of ["Before", "24 hours", "7 days", "Ongoing"]) {
      await userEvent.click(screen.getByRole("tab", { name }));
      await expectNoAxeViolations(screen.getByRole("main"));
    }
  });
});
