import { ApiClientError } from "@slj/api-client";
import type { DashboardResponse, MeResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";

const { me, dashboard } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  dashboard: vi.fn<() => Promise<DashboardResponse>>(),
}));

vi.mock("../../lib/api.js", () => ({ api: { me, dashboard } }));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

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
    {
      id: null,
      key: "housing.find",
      title: "Find housing",
      reason: "You arrive in Phoenix in 12 days without secured housing.",
      priority: "CRITICAL",
      category: "HOUSING",
      estimateMinutes: null,
    },
  ],
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  openTaskCount: 1,
  doneTaskCount: 0,
  nextAction: null,
};

function renderDashboard() {
  const router = createMemoryRouter(routes, { initialEntries: ["/dashboard"] });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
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
    me.mockResolvedValue({
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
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
    expect(main().getByRole("heading", { name: "Find housing" })).toBeInTheDocument();
    expect(main().getByText("Critical")).toBeInTheDocument();
    expect(
      main().getByText("You arrive in Phoenix in 12 days without secured housing."),
    ).toBeInTheDocument();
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
    [-3, "Day 3 in Phoenix"],
    [1, "1 day until you land in Phoenix"],
  ])("AC4: %i days until arrival reads %s", async (daysUntilArrival, heading) => {
    dashboard.mockResolvedValue({ ...DATA, daysUntilArrival });
    renderDashboard();
    expect(await h1(heading)).toBeInTheDocument();
  });

  it("hides the days tag after arrival", async () => {
    dashboard.mockResolvedValue({ ...DATA, daysUntilArrival: -3 });
    renderDashboard();
    await h1("Day 3 in Phoenix");
    expect(screen.queryByText(/-3/)).not.toBeInTheDocument();
  });

  it("AC5: shows the empty copy when there are no priorities", async () => {
    dashboard.mockResolvedValue({ ...DATA, topPriorities: [] });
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
    expect(await h1("Set up your move")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/onboarding");
  });
});
