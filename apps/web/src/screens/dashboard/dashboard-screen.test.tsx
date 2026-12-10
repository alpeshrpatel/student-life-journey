import { ApiClientError } from "@slj/api-client";
import type { DashboardResponse, MeResponse, PlanResponse, TaskDto } from "@slj/contracts";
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

const { me, dashboard, updateTask, getPlan, listTasks, getRelocation } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  dashboard: vi.fn<() => Promise<DashboardResponse>>(),
  updateTask: vi.fn<(id: string, body: { status?: string }) => Promise<TaskDto>>(),
  getPlan: vi.fn<() => Promise<PlanResponse>>(),
  listTasks: vi.fn(() => Promise.resolve({ tasks: [] })),
  getRelocation: vi.fn(() => Promise.reject(new Error("not needed"))),
}));

vi.mock("../../lib/api.js", () => ({
  api: { me, dashboard, updateTask, getPlan, listTasks, getRelocation },
}));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

const priority = (
  n: number,
  title: string,
  overrides: Partial<DashboardResponse["topPriorities"][number]> = {},
) => ({
  id: `t_${String(n)}`,
  key: `before.k${String(n)}`,
  title,
  reason: `Why ${title}`,
  priority: "HIGH" as const,
  category: "DAILY_LIVING" as const,
  estimateMinutes: 10,
  ...overrides,
});

const DATA: DashboardResponse = {
  greetingName: "Alex Rivera",
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  daysUntilArrival: 12,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  currency: "USD",
  topPriorities: [
    priority(1, "Find housing", {
      key: "before.housing.find",
      reason: "You arrive in Phoenix in 12 days without secured housing.",
      priority: "CRITICAL",
      category: "HOUSING",
      estimateMinutes: null,
    }),
    priority(2, "Book airport transport"),
    priority(3, "Order a SIM card"),
    priority(4, "Pack documents"),
  ],
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  openTaskCount: 30,
  doneTaskCount: 0,
  nextAction: {
    taskId: "t_1",
    title: "Find housing",
    reason: "You arrive in Phoenix in 12 days without secured housing.",
    screen: "housing",
  },
  readiness: null,
};

const taskDto = (id: string, status: TaskDto["status"]): TaskDto => ({
  id,
  title: "x",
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
  templateKey: null,
  completedAt: null,
});

function renderDashboard(state?: unknown) {
  const router = createMemoryRouter(routes, {
    initialEntries: [state === undefined ? "/dashboard" : { pathname: "/dashboard", state }],
  });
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

const h1 = (name: string) => screen.findByRole("heading", { level: 1, name });
const main = () => within(screen.getByRole("main"));

describe("DashboardScreen", () => {
  beforeEach(() => {
    me.mockReset();
    dashboard.mockReset();
    updateTask.mockReset();
    getPlan.mockReset();
    me.mockResolvedValue({
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
    dashboard.mockResolvedValue(DATA);
  });

  it("AC1: shows the countdown heading and the top priority", async () => {
    renderDashboard();
    expect(await h1("12 days until you land in Phoenix")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(main().getByText(/, Alex$/)).toBeInTheDocument();
    expect(main().getByText("Mon, Nov 16 · 15:40")).toBeInTheDocument();
    expect(main().getByText("Chicago → Phoenix")).toBeInTheDocument();
    expect(main().getByRole("checkbox", { name: "Complete: Find housing" })).toBeInTheDocument();
    expect(main().getByText("Critical")).toBeInTheDocument();
  });

  it("fills the shell with the days tag and the arrival block", async () => {
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    expect(within(screen.getByRole("banner", { hidden: true })).getByText("12 days")).toBeVisible();
    const sidebar = within(screen.getByRole("complementary"));
    expect(sidebar.getByText("Arrival")).toBeInTheDocument();
    expect(sidebar.getByText("12 days")).toBeInTheDocument();
    expect(sidebar.getByText("Chicago → Phoenix")).toBeInTheDocument();
  });

  it("AC2: shows skeletons and no populated text while pending", async () => {
    dashboard.mockReturnValue(new Promise<DashboardResponse>(() => undefined));
    renderDashboard();
    expect(await screen.findByText("Loading your plan…")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-skeleton]")).toHaveLength(4);
    expect(screen.queryByText("Top priorities")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("AC3: shows the error copy and refetches on Try again", async () => {
    dashboard.mockRejectedValueOnce(new ApiClientError(500, "INTERNAL", "boom"));
    renderDashboard();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't load your plan.Check your connection and try again.",
    );
    expect(dashboard).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await h1("12 days until you land in Phoenix")).toBeInTheDocument();
    expect(dashboard).toHaveBeenCalledTimes(2);
  });

  it.each([
    [0, "Today you land in Phoenix"],
    [-2, "Day 3 in Phoenix"],
    [1, "1 day until you land in Phoenix"],
  ])("AC4: %i days until arrival reads %s", async (daysUntilArrival, heading) => {
    const journeyPhase =
      daysUntilArrival > 0 ? "PRE_ARRIVAL" : daysUntilArrival === 0 ? "ARRIVAL_DAY" : "FIRST_WEEK";
    dashboard.mockResolvedValue({ ...DATA, daysUntilArrival, journeyPhase });
    renderDashboard();
    expect(await h1(heading)).toBeInTheDocument();
  });

  it("hides the days tag after arrival", async () => {
    dashboard.mockResolvedValue({ ...DATA, daysUntilArrival: -3, journeyPhase: "FIRST_WEEK" });
    renderDashboard();
    await h1("Day 4 in Phoenix");
    expect(screen.queryByText(/-3/)).not.toBeInTheDocument();
  });

  it("AC5: shows the empty copy when there are no priorities", async () => {
    dashboard.mockResolvedValue({ ...DATA, topPriorities: [], nextAction: null });
    renderDashboard();
    expect(await screen.findByText("All caught up.")).toBeInTheDocument();
    expect(
      screen.getByText("Open the Plan tab for what's next in your journey."),
    ).toBeInTheDocument();
  });

  it("greets without a comma when there is no name", async () => {
    dashboard.mockResolvedValue({ ...DATA, greetingName: null });
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    expect(main().getByText(/^(Up late|Good (morning|afternoon|evening))$/)).toBeInTheDocument();
  });

  it("goes to onboarding when the API says it is required", async () => {
    dashboard.mockRejectedValue(new ApiClientError(409, "ONBOARDING_REQUIRED", "Onboard first"));
    const router = renderDashboard();
    expect(await h1("Where's your next chapter?")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/onboarding");
  });

  it("R1 AC1: four rows with Complete names and a Next card to Housing", async () => {
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    expect(main().getAllByRole("checkbox", { name: /^Complete: / })).toHaveLength(4);
    const next = within(main().getByRole("region", { name: "Find housing" }));
    expect(next.getByRole("link", { name: "Open Housing" })).toHaveAttribute("href", "/housing");
  });

  it("R1 AC2: completing hides the row at once, PATCHes, and Undo PATCHes OPEN", async () => {
    let resolve: (task: TaskDto) => void = () => undefined;
    updateTask.mockImplementationOnce(
      () =>
        new Promise<TaskDto>((r) => {
          resolve = r;
        }),
    );
    updateTask.mockResolvedValueOnce(taskDto("t_2", "OPEN"));
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    await userEvent.click(
      main().getByRole("checkbox", { name: "Complete: Book airport transport" }),
    );
    expect(main().queryByRole("checkbox", { name: "Complete: Book airport transport" })).toBeNull();
    expect(updateTask).toHaveBeenCalledWith("t_2", { status: "DONE" });
    resolve(taskDto("t_2", "DONE"));
    const undo = await screen.findByRole("button", { name: "Undo" });
    expect(screen.getByText("Done")).toBeInTheDocument();
    await userEvent.click(undo);
    await waitFor(() => {
      expect(updateTask).toHaveBeenLastCalledWith("t_2", { status: "OPEN" });
    });
  });

  it("R1 AC3: a failed PATCH brings the row back with a toast", async () => {
    updateTask.mockRejectedValueOnce(new ApiClientError(500, "INTERNAL", "boom"));
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    await userEvent.click(main().getByRole("checkbox", { name: "Complete: Order a SIM card" }));
    expect(await screen.findByText("That didn't save. Try again.")).toBeInTheDocument();
    expect(
      main().getByRole("checkbox", { name: "Complete: Order a SIM card" }),
    ).toBeInTheDocument();
  });

  it("R1 AC5: the housing banner shows while searching and not when SECURED", async () => {
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    expect(main().getByText("Housing not secured — evaluate your options")).toBeInTheDocument();
    expect(main().getByRole("link", { name: "Fix this" })).toHaveAttribute("href", "/housing");
  });

  it("R1 AC5 (negative): SECURED shows no housing banner", async () => {
    dashboard.mockResolvedValue({ ...DATA, housingStatus: "SECURED", housingBudgetMinor: null });
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    expect(main().queryByText("Housing not secured — evaluate your options")).toBeNull();
  });

  it("R1 AC6: no axe violations and exactly one h1", async () => {
    renderDashboard();
    await h1("12 days until you land in Phoenix");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    await expectNoAxeViolations(screen.getByRole("main"));
  });

  it("first-time toast shows once and the first reason is open", async () => {
    const router = renderDashboard({ justOnboarded: true });
    expect(await screen.findByText("Your plan is ready.")).toBeInTheDocument();
    // The dashboard answer arrives after the toast; wait for it instead of racing it.
    expect(
      await main().findByText("You arrive in Phoenix in 12 days without secured housing."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.state).toBeNull();
    });
  });

  it("an R0 profile without tasks offers to build the plan", async () => {
    dashboard.mockResolvedValue({
      ...DATA,
      topPriorities: [],
      nextAction: null,
      openTaskCount: 0,
      doneTaskCount: 0,
    });
    getPlan.mockReturnValue(new Promise<PlanResponse>(() => undefined));
    renderDashboard();
    await userEvent.click(await screen.findByRole("button", { name: "Build my plan" }));
    expect(getPlan).toHaveBeenCalledTimes(1);
  });
});
