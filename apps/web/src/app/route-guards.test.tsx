import { ApiClientError } from "@slj/api-client";
import type { MeResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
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
vi.mock("../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));
const { goToLandingPage } = vi.hoisted(() => ({ goToLandingPage: vi.fn() }));
vi.mock("../lib/site-url.js", () => ({ goToLandingPage }));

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
    goToLandingPage.mockReset();
  });

  it("AC1: signed out, /dashboard shows /signin", async () => {
    me.mockRejectedValue(new ApiClientError(401, "UNAUTHENTICATED", "Sign in required"));
    const router = renderAt("/dashboard");
    expect(await heading("Know what to do next.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/signin");
  });

  it("a non-auth failure of /me also lands on /signin", async () => {
    me.mockRejectedValue(new ApiClientError(0, "NETWORK", "offline"));
    const router = renderAt("/plan");
    expect(await heading("Know what to do next.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/signin");
  });

  it("AC2: signed in but not onboarded, /dashboard shows /onboarding", async () => {
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
    const router = renderAt("/dashboard");
    expect(await heading("Set up your move")).toBeInTheDocument();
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
    expect(await heading("Set up your move")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/onboarding");
  });

  it("signed out, / goes to the landing page and never loops through /signin", async () => {
    me.mockRejectedValue(new ApiClientError(401, "UNAUTHENTICATED", "Sign in required"));
    const router = renderAt("/");
    await waitFor(() => expect(goToLandingPage).toHaveBeenCalledTimes(1));
    expect(router.state.location.pathname).toBe("/");
  });

  it("signed out, /signin stays the sign-in page and does not leave the app", async () => {
    me.mockRejectedValue(new ApiClientError(401, "UNAUTHENTICATED", "Sign in required"));
    const router = renderAt("/signin");
    expect(await heading("Know what to do next.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/signin");
    expect(goToLandingPage).not.toHaveBeenCalled();
  });

  it("signed in but not onboarded, / goes to /onboarding", async () => {
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
    const router = renderAt("/");
    expect(await heading("Set up your move")).toBeInTheDocument();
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
