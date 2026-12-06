import type {
  DashboardResponse,
  EvaluateHousingRequest,
  EvaluateHousingResponse,
  HousingOptionListResponse,
  MeResponse,
  RelocationResponse,
} from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";
import { aLegal, aProfile } from "../../test/profile.js";
import { ToastProvider } from "../../ui/toast.js";

const { me, dashboard, getRelocation, listHousingOptions, evaluateHousing } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  dashboard: vi.fn<() => Promise<DashboardResponse>>(),
  getRelocation: vi.fn<() => Promise<RelocationResponse>>(),
  listHousingOptions: vi.fn<() => Promise<HousingOptionListResponse>>(),
  evaluateHousing: vi.fn<(body: EvaluateHousingRequest) => Promise<EvaluateHousingResponse>>(),
}));
vi.mock("../../lib/api.js", () => ({
  api: { me, dashboard, getRelocation, listHousingOptions, evaluateHousing },
}));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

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

function renderHousing() {
  const router = createMemoryRouter(routes, { initialEntries: ["/housing"] });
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
}

async function runNumbers() {
  await userEvent.type(await screen.findByRole("textbox", { name: /^Rent/ }), "1,100");
  await userEvent.click(screen.getByRole("button", { name: "Run the numbers" }));
}

describe("HousingScreen offline (S-R2-007)", () => {
  beforeEach(() => {
    for (const fn of [me, dashboard, getRelocation, listHousingOptions, evaluateHousing]) {
      fn.mockReset();
    }
    me.mockResolvedValue({
      user: { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null },
      onboarded: true,
      profile: aProfile,
      legal: aLegal,
    });
    dashboard.mockResolvedValue(DASHBOARD);
    getRelocation.mockRejectedValue(new Error("not needed"));
    listHousingOptions.mockResolvedValue({ options: [], housingBudgetMinor: 125000 });
    evaluateHousing.mockRejectedValue(new Error("must not be called offline"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("AC1 and AC4: offline, the numbers still appear, nothing is requested, and Save is disabled with its hint", async () => {
    vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(false);
    renderHousing();
    await runNumbers();
    expect(await screen.findByText("Compatible with your budget")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save option" })).toBeDisabled();
    expect(
      screen.getByText("Offline — the numbers above are exact, but saving needs a connection."),
    ).toBeInTheDocument();
    expect(evaluateHousing).not.toHaveBeenCalled();
  });

  it("online, Save is enabled and the numbers are double-checked in the background", async () => {
    evaluateHousing.mockImplementation(() => new Promise(() => undefined));
    renderHousing();
    await runNumbers();
    expect(await screen.findByText("Compatible with your budget")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save option" })).toBeEnabled();
    await waitFor(() => expect(evaluateHousing).toHaveBeenCalledTimes(1));
  });
});
