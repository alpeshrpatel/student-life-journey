import { ApiClientError } from "@slj/api-client";
import type { MeResponse, OnboardingRequestInput, RelocationResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";
import { ToastProvider } from "../../ui/toast.js";
import { aLegal, aProfile } from "../../test/profile.js";

const { me, completeOnboarding } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  completeOnboarding: vi.fn<(body: OnboardingRequestInput) => Promise<RelocationResponse>>(),
}));

vi.mock("../../lib/api.js", () => ({
  api: {
    me,
    completeOnboarding,
    config: () =>
      Promise.resolve({
        flags: {},
        minClientVersion: "0.0.0",
        legal: { privacyVersion: "2026-11-beta", termsVersion: "2026-11-beta" },
      }),
    dashboard: () =>
      Promise.resolve({
        greetingName: "Alex Rivera",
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
        openTaskCount: 0,
        doneTaskCount: 0,
        nextAction: null,
      }),
  },
}));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

const user = { id: "u_1", email: "alex@example.com", name: "Alex Rivera", image: null };
const RELOCATION: RelocationResponse = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
  homeLabel: null,
  currency: "USD",
  onboardingCompletedAt: "2026-11-30T19:00:00.000Z",
};

async function renderWizard() {
  const router = createMemoryRouter(routes, { initialEntries: ["/onboarding"] });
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
  await screen.findByRole("heading", { name: "Set up your move" });
  return router;
}

const field = (name: string) => screen.getByLabelText(name, { exact: false });

async function fillRoute(u: UserEvent) {
  await u.type(field("Coming from"), "Chicago");
  await u.type(field("Moving to"), "Phoenix");
  await u.type(field("Arrival date"), "2026-11-16");
  await u.type(field("Arrival time"), "15:40");
  await u.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText("Step 2 of 2 · Money and housing");
}

describe("OnboardingScreen", () => {
  beforeEach(() => {
    me.mockReset();
    completeOnboarding.mockReset();
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("AC1: submits minor-unit budgets once and navigates to /dashboard", async () => {
    const u = userEvent.setup();
    const router = await renderWizard();
    expect(field("Coming from")).toHaveFocus();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.type(field("Monthly housing budget"), "1250");
    completeOnboarding.mockImplementation(() => {
      me.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
      return Promise.resolve(RELOCATION);
    });
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(
      await screen.findByRole("heading", { name: "12 days until you land in Phoenix" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
    expect(completeOnboarding).toHaveBeenCalledTimes(1);
    expect(completeOnboarding).toHaveBeenCalledWith({
      origin: "Chicago",
      destination: "Phoenix",
      arrivalDate: "2026-11-16",
      arrivalTime: "15:40",
      monthlyBudgetMinor: 240000,
      housingStatus: "SEARCHING",
      housingBudgetMinor: 125000,
      ageConfirmed: true,
      analyticsConsent: "denied",
      acceptedTermsVersion: "2026-11-beta",
      acceptedPrivacyVersion: "2026-11-beta",
    });
  });

  it("AC5: without the age box the submit shows the error and sends nothing", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.type(field("Monthly housing budget"), "1250");
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Confirm that you are 16 or older to continue.",
    );
    expect(completeOnboarding).not.toHaveBeenCalled();
  });

  it("the analytics box is optional and is sent as granted when ticked", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.type(field("Monthly housing budget"), "1250");
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByLabelText("Help improve the app with anonymous usage statistics"));
    completeOnboarding.mockReturnValue(new Promise<RelocationResponse>(() => undefined));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({ ageConfirmed: true, analyticsConsent: "granted" }),
    );
  });

  it("AC2: an empty destination blocks Continue and announces the message", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await u.type(field("Coming from"), "Chicago");
    await u.type(field("Arrival date"), "2026-11-16");
    await u.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tell us both cities so we can plan the journey.",
    );
    expect(screen.getByText("Step 1 of 2 · Route")).toBeInTheDocument();
    expect(field("Moving to")).toHaveAttribute("aria-invalid", "true");
  });

  it("AC3: searching without a housing budget shows the message and sends nothing", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A rough housing budget is fine.");
    expect(completeOnboarding).not.toHaveBeenCalled();
  });

  it("Already secured hides the housing budget and sends null", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400.50");
    await u.type(field("Monthly housing budget"), "900");
    await u.click(screen.getByLabelText("Already secured"));
    expect(screen.queryByLabelText("Monthly housing budget", { exact: false })).toBeNull();
    completeOnboarding.mockReturnValue(new Promise<RelocationResponse>(() => undefined));
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({
        monthlyBudgetMinor: 240050,
        housingStatus: "SECURED",
        housingBudgetMinor: null,
      }),
    );
  });

  it("shows the submitting state naming the destination while the request is pending", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.type(field("Monthly housing budget"), "1250");
    completeOnboarding.mockReturnValue(new Promise<RelocationResponse>(() => undefined));
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Building your plan for Phoenix…");
  });

  it("AC4: an API failure shows the banner and keeps every answer", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.type(field("Monthly housing budget"), "1250");
    completeOnboarding.mockRejectedValue(new ApiClientError(500, "INTERNAL", "boom"));
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't save that. Your answers are still here — try again.",
    );
    expect(field("Total monthly budget")).toHaveValue("2400");
    expect(field("Monthly housing budget")).toHaveValue("1250");
    await u.click(screen.getByRole("button", { name: "Back" }));
    expect(field("Coming from")).toHaveValue("Chicago");
    expect(field("Moving to")).toHaveValue("Phoenix");
    expect(field("Arrival date")).toHaveValue("2026-11-16");
    expect(field("Arrival time")).toHaveValue("15:40");
  });

  it("AC5: Back then Continue keeps earlier values", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.click(screen.getByRole("button", { name: "Back" }));
    expect(field("Coming from")).toHaveValue("Chicago");
    expect(field("Moving to")).toHaveValue("Phoenix");
    await u.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("Step 2 of 2 · Money and housing");
    expect(field("Total monthly budget")).toHaveValue("2400");
  });

  it("offline: shows the banner and disables the submit button", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const u = userEvent.setup();
    await renderWizard();
    expect(screen.getByRole("alert")).toHaveTextContent("You're offline.");
    await fillRoute(u);
    expect(screen.getByRole("button", { name: "Show my plan" })).toBeDisabled();
  });

  it("Enter in a field advances the current step", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await u.type(field("Coming from"), "Chicago");
    await u.type(field("Moving to"), "Phoenix");
    await u.type(field("Arrival date"), "2020-01-01");
    await u.type(field("Moving to"), "{Enter}");
    expect(await screen.findByText("Step 2 of 2 · Money and housing")).toBeInTheDocument();
  });
});
