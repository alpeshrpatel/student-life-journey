import type { DashboardResponse, MeResponse, TaskDto, TaskListResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import { ToastProvider } from "../../ui/toast.js";
import { aLegal, aProfile } from "../../test/profile.js";

const { me, dashboard, listTasks, getRelocation, updateTask } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  dashboard: vi.fn<() => Promise<DashboardResponse>>(),
  listTasks: vi.fn<() => Promise<TaskListResponse>>(),
  getRelocation: vi.fn(),
  updateTask: vi.fn<(id: string, body: { status?: string }) => Promise<TaskDto>>(),
}));

vi.mock("../../lib/api.js", () => ({
  api: { me, dashboard, listTasks, getRelocation, updateTask },
}));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

const DASHBOARD = {
  greetingName: "Priya",
  origin: "Delhi, India",
  destination: "Toronto, Canada",
  arrivalDate: "2027-01-05",
  arrivalTime: null,
  daysUntilArrival: 27,
  housingStatus: "SEARCHING",
  housingBudgetMinor: null,
  currency: "CAD",
  topPriorities: [],
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  openTaskCount: 3,
  doneTaskCount: 1,
  nextAction: null,
  readiness: null,
} satisfies DashboardResponse;

const doc = (
  id: string,
  title: string,
  templateKey: string,
  status: TaskDto["status"],
): TaskDto => ({
  id,
  title,
  reason: null,
  priority: "HIGH",
  phase: "BEFORE_ARRIVAL",
  dayIndex: null,
  category: "TRAVEL",
  status,
  source: "BASELINE",
  estimateMinutes: null,
  dueDate: null,
  sortOrder: 1,
  templateKey,
  completedAt: status === "DONE" ? "2026-12-01T10:00:00.000Z" : null,
});

function renderAt(path: string) {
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

describe("guide screens", () => {
  beforeEach(() => {
    for (const fn of [me, dashboard, listTasks, getRelocation, updateTask]) fn.mockReset();
    me.mockResolvedValue({
      user: { id: "u_1", email: "p@example.com", name: "Priya", image: null },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
    dashboard.mockResolvedValue(DASHBOARD);
    getRelocation.mockResolvedValue({ intake: { purpose: "STUDY" } });
    listTasks.mockResolvedValue({
      tasks: [
        doc("d1", "Passport valid for your whole stay", "docs.passport", "DONE"),
        doc("d2", "Letter of admission", "docs.admission", "OPEN"),
        doc("d3", "Old dismissed paper", "docs.lease", "DISMISSED"),
        { ...doc("t1", "Find housing", "before.housing.find", "OPEN"), category: "HOUSING" },
      ],
    });
  });

  it("Visa opens on the route's country with official links only", async () => {
    renderAt("/visa");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Your visa route to Canada" }),
    ).toBeInTheDocument();
    const links = main()
      .getAllByRole("link")
      .map((a) => a.getAttribute("href") ?? "")
      .filter((href) => href.startsWith("http"));
    expect(links.length).toBeGreaterThan(3);
    for (const href of links) expect(href).toMatch(/^https:\/\//);
    expect(main().getByRole("radio", { name: /^Study/ })).toHaveAttribute("aria-checked", "true");
    await expectNoAxeViolations(screen.getByRole("main"));
  });

  it("Visa says no visa is needed for a domestic move", async () => {
    dashboard.mockResolvedValue({ ...DASHBOARD, origin: "Chicago, IL", destination: "Austin, TX" });
    renderAt("/visa");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Moving within United States" }),
    ).toBeInTheDocument();
  });

  it("Rule changes lists dated changes for the country and filters by audience", async () => {
    renderAt("/rules");
    expect(
      await screen.findByRole("heading", { level: 1, name: "What changed in Canada" }),
    ).toBeInTheDocument();
    const before = main().getAllByRole("article").length;
    expect(before).toBeGreaterThan(0);
    await userEvent.click(main().getByRole("radio", { name: /^Work/ }));
    expect(main().queryAllByRole("article").length).toBeLessThanOrEqual(before);
    await expectNoAxeViolations(screen.getByRole("main"));
  });

  it("Documents shows only document tasks, skips dismissed ones and counts what's ready", async () => {
    renderAt("/documents");
    expect(
      await screen.findByRole("heading", { level: 1, name: "1 of 2 documents ready" }),
    ).toBeInTheDocument();
    expect(main().getByText("Letter of admission")).toBeInTheDocument();
    expect(main().queryByText("Old dismissed paper")).toBeNull();
    expect(main().queryByText("Find housing")).toBeNull();
    await expectNoAxeViolations(screen.getByRole("main"));
  });
});
