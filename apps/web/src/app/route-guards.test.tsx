import { ApiClientError } from "@slj/api-client";
import type { MeResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "./router.js";
import { SessionProvider } from "./session.js";
import { ToastProvider } from "../ui/toast.js";
import { aLegal, aProfile } from "../test/profile.js";

const { me } = vi.hoisted(() => ({ me: vi.fn<() => Promise<MeResponse>>() }));

const DASHBOARD = {
  greetingName: "Alex Rivera",
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: null,
  daysUntilArrival: 12,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  currency: "USD",
  topPriorities: [],
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  openTaskCount: 0,
  doneTaskCount: 0,
  nextAction: null,
};
const HOME = "12 days until you land in Phoenix";

vi.mock("../lib/api.js", () => ({
  api: {
    me,
    config: () => new Promise(() => undefined),
    dashboard: () => Promise.resolve(DASHBOARD),
  },
}));
const { anonymous } = vi.hoisted(() => ({
  anonymous: vi.fn<() => Promise<{ error: unknown }>>(),
}));
vi.mock("../lib/auth-client.js", () => ({
  authClient: { signOut: vi.fn(), signIn: { anonymous } },
}));
const { goToLandingPage } = vi.hoisted(() => ({ goToLandingPage: vi.fn() }));
vi.mock("../lib/site-url.js", () => ({ goToLandingPage }));

const UNAUTHENTICATED = new ApiClientError(401, "UNAUTHENTICATED", "Sign in required");

const user = { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null };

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

const heading = (name: string) => screen.findByRole("heading", { name });

describe("route guards", () => {
  beforeEach(() => {
    me.mockReset();
    anonymous.mockReset();
    anonymous.mockResolvedValue({ error: null });
    goToLandingPage.mockReset();
  });

  it("open access: no session starts a guest one and continues to onboarding", async () => {
    me.mockRejectedValueOnce(UNAUTHENTICATED).mockResolvedValue({
      user: { ...user, name: null, isGuest: true },
      onboarded: false,
      profile: aProfile,
      legal: aLegal,
    });
    const router = renderAt("/dashboard");
    expect(await heading("Where's your next chapter?")).toBeInTheDocument();
    expect(anonymous).toHaveBeenCalledTimes(1);
    expect(router.state.location.pathname).toBe("/onboarding");
    expect(goToLandingPage).not.toHaveBeenCalled();
  });

  it("if the guest session cannot start, shows a retry and never loops", async () => {
    me.mockRejectedValue(UNAUTHENTICATED);
    anonymous.mockResolvedValue({ error: { status: 429 } });
    renderAt("/dashboard");
    expect(await heading("We couldn't open Landed.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(anonymous).toHaveBeenCalledTimes(1);
  });

  it("if /me still says 401 after a guest session starts, stops after one try", async () => {
    me.mockRejectedValue(UNAUTHENTICATED);
    renderAt("/tasks");
    expect(await heading("We couldn't open Landed.")).toBeInTheDocument();
    expect(anonymous).toHaveBeenCalledTimes(1);
  });

  it("a network failure of /me shows the retry, not a guest start", async () => {
    me.mockRejectedValue(new ApiClientError(0, "NETWORK", "offline"));
    renderAt("/plan");
    expect(await heading("We couldn't open Landed.")).toBeInTheDocument();
    expect(anonymous).not.toHaveBeenCalled();
  });

  it("AC2: signed in but not onboarded, /dashboard shows /onboarding", async () => {
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
    const router = renderAt("/dashboard");
    expect(await heading("Where's your next chapter?")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/onboarding");
  });

  it("AC3: signed in and onboarded, /signin shows /dashboard", async () => {
    me.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
    const router = renderAt("/signin");
    expect(await heading(HOME)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
  });

  it("signed in but not onboarded, /signin goes to /onboarding", async () => {
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
    const router = renderAt("/signin");
    expect(await heading("Where's your next chapter?")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/onboarding");
  });

  it("open access: / with no session never leaves for the landing page", async () => {
    me.mockRejectedValueOnce(UNAUTHENTICATED).mockResolvedValue({
      user: { ...user, isGuest: true },
      onboarded: false,
      profile: aProfile,
      legal: aLegal,
    });
    const router = renderAt("/");
    expect(await heading("Where's your next chapter?")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/onboarding");
    expect(goToLandingPage).not.toHaveBeenCalled();
  });

  it("signed in but not onboarded, / goes to /onboarding", async () => {
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
    const router = renderAt("/");
    expect(await heading("Where's your next chapter?")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/onboarding");
    expect(goToLandingPage).not.toHaveBeenCalled();
  });

  it("/ redirects to /dashboard", async () => {
    me.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
    const router = renderAt("/");
    expect(await heading(HOME)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
  });

  it.each(["/dashboard", "/onboarding", "/settings"])(
    "AC4: while /me is pending, %s shows only the loading state",
    async (path) => {
      me.mockReturnValue(new Promise<MeResponse>(() => undefined));
      const router = renderAt(path);
      expect(await screen.findByRole("status")).toHaveTextContent("Checking your session…");
      expect(screen.queryByRole("heading")).not.toBeInTheDocument();
      expect(router.state.location.pathname).toBe(path);
    },
  );
});
