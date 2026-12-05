import { ApiClientError } from "@slj/api-client";
import type { MeResponse, OnboardingRequestInput, RelocationResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";
import { ToastProvider } from "../../ui/toast.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import { aLegal, aProfile } from "../../test/profile.js";

const { me, completeOnboarding, updateMe } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  updateMe: vi.fn<(body: { currency?: string }) => Promise<MeResponse>>(),
  completeOnboarding: vi.fn<(body: OnboardingRequestInput) => Promise<RelocationResponse>>(),
}));

vi.mock("../../lib/api.js", () => ({
  api: {
    me,
    completeOnboarding,
    updateMe,
    autocompleteCity: () => Promise.resolve({ suggestions: [] }),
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
  await screen.findByText("Step 2 of 3 · Money and housing");
}

/** Steps 1 and 2 with valid answers, ending on step 3. */
async function toStep3(u: UserEvent, opts: { monthly?: string; housing?: string } = {}) {
  await fillRoute(u);
  await u.type(field("Total monthly budget"), opts.monthly ?? "2400");
  if (opts.housing !== "") await u.type(field("Monthly housing budget"), opts.housing ?? "1250");
  await u.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByText("Step 3 of 3 · Getting around");
}

const never = () => new Promise<RelocationResponse>(() => undefined);

describe("OnboardingScreen", () => {
  beforeEach(() => {
    me.mockReset();
    completeOnboarding.mockReset();
    updateMe.mockReset();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/");
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("AC1: three steps send one PUT with minor-unit budgets and the legal versions, then open /dashboard", async () => {
    const u = userEvent.setup();
    const router = await renderWizard();
    expect(field("Coming from")).toHaveFocus();
    await toStep3(u);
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
      transportPrefs: ["PUBLIC_TRANSIT"],
      ageConfirmed: true,
      analyticsConsent: "denied",
      acceptedTermsVersion: "2026-11-beta",
      acceptedPrivacyVersion: "2026-11-beta",
    });
    expect(updateMe).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem("slj.onboarding.draft")).toBeNull();
  });

  it("AC4: step 3 without the age box shows the error and sends nothing", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Confirm that you are 16 or older to continue.",
    );
    expect(completeOnboarding).not.toHaveBeenCalled();
  });

  it("the analytics box is optional and is sent as granted when ticked", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByLabelText("Help improve the app with anonymous usage statistics"));
    completeOnboarding.mockReturnValue(never());
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({ ageConfirmed: true, analyticsConsent: "granted" }),
    );
  });

  it("an empty destination blocks Continue and announces the message", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await u.type(field("Coming from"), "Chicago");
    await u.type(field("Arrival date"), "2026-11-16");
    await u.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tell us both cities so we can plan the journey.",
    );
    expect(screen.getByText("Step 1 of 3 · Route")).toBeInTheDocument();
    expect(field("Moving to")).toHaveAttribute("aria-invalid", "true");
  });

  it("AC5: searching with an empty housing budget keeps step 2 and shows the message", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A rough housing budget is fine.");
    expect(screen.getByText("Step 2 of 3 · Money and housing")).toBeInTheDocument();
    expect(completeOnboarding).not.toHaveBeenCalled();
  });

  it("Already secured hides the housing budget and sends null", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400.50");
    await u.type(field("Monthly housing budget"), "900");
    await u.click(screen.getByRole("radio", { name: "Already secured" }));
    expect(screen.queryByLabelText("Monthly housing budget", { exact: false })).toBeNull();
    await u.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("Step 3 of 3 · Getting around");
    completeOnboarding.mockReturnValue(never());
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

  it("transport preferences are chips: Public transit is preselected and the choice is sent", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    expect(screen.getByRole("checkbox", { name: "Public transit" })).toBeChecked();
    await u.click(screen.getByRole("checkbox", { name: "Bike" }));
    await u.click(screen.getByRole("checkbox", { name: "Public transit" }));
    completeOnboarding.mockReturnValue(never());
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({ transportPrefs: ["BIKE"] }),
    );
  });

  it("a different currency converts by its own minor units and is saved to the profile", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.selectOptions(field("Currency"), "JPY");
    await u.type(field("Total monthly budget"), "240000");
    await u.type(field("Monthly housing budget"), "90000");
    await u.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("Step 3 of 3 · Getting around");
    completeOnboarding.mockResolvedValue(RELOCATION);
    updateMe.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    await vi.waitFor(() => expect(updateMe).toHaveBeenCalledWith({ currency: "JPY" }));
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({ monthlyBudgetMinor: 240000, housingBudgetMinor: 90000 }),
    );
  });

  it("the summary lists the answers and Edit jumps back to that step", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    const summary = screen.getByRole("region", { name: "Your answers" });
    expect(summary).toHaveTextContent("Chicago to Phoenix");
    expect(summary).toHaveTextContent("$2,400 a month");
    expect(summary).toHaveTextContent("still searching, up to $1,250");
    await u.click(screen.getByRole("button", { name: "Edit Money and housing" }));
    expect(await screen.findByText("Step 2 of 3 · Money and housing")).toBeInTheDocument();
    expect(field("Total monthly budget")).toHaveValue("2400");
  });

  it("AC7: no axe violations on any of the three steps", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await expectNoAxeViolations(document.body);
    await fillRoute(u);
    await expectNoAxeViolations(document.body);
    await u.type(field("Total monthly budget"), "2400");
    await u.type(field("Monthly housing budget"), "1250");
    await u.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("Step 3 of 3 · Getting around");
    await expectNoAxeViolations(document.body);
  });

  it("the progress bar reports the step", async () => {
    const u = userEvent.setup();
    await renderWizard();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "33");
    await fillRoute(u);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "67");
  });

  it("AC6: answers are restored after leaving for the Terms page and coming back", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    await u.click(screen.getByLabelText("I am 16 or older"));
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/legal/terms");
    cleanup();
    await renderWizard();
    expect(screen.getByText("Step 3 of 3 · Getting around")).toBeInTheDocument();
    expect(screen.getByLabelText("I am 16 or older")).toBeChecked();
    await u.click(screen.getByRole("button", { name: "Edit Route" }));
    expect(field("Coming from")).toHaveValue("Chicago");
    expect(field("Moving to")).toHaveValue("Phoenix");
    expect(field("Arrival date")).toHaveValue("2026-11-16");
  });

  it("the browser back button returns to the previous step", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    expect(window.location.hash).toBe("#step-2");
    window.history.back();
    expect(await screen.findByText("Step 1 of 3 · Route")).toBeInTheDocument();
    expect(field("Coming from")).toHaveValue("Chicago");
  });

  it("shows the submitting state naming the destination while the request is pending", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    completeOnboarding.mockReturnValue(never());
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Building your plan for Phoenix…");
  });

  it("an API failure shows the banner and keeps every answer", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    completeOnboarding.mockRejectedValue(new ApiClientError(500, "INTERNAL", "boom"));
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't save that. Your answers are still here — try again.",
    );
    await u.click(screen.getByRole("button", { name: "Back" }));
    expect(field("Total monthly budget")).toHaveValue("2400");
    expect(field("Monthly housing budget")).toHaveValue("1250");
    await u.click(screen.getByRole("button", { name: "Back" }));
    expect(field("Coming from")).toHaveValue("Chicago");
    expect(field("Moving to")).toHaveValue("Phoenix");
    expect(field("Arrival date")).toHaveValue("2026-11-16");
    expect(field("Arrival time")).toHaveValue("15:40");
  });

  it("a 422 from the server jumps to the step that owns the first bad field", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await toStep3(u);
    completeOnboarding.mockRejectedValue(
      new ApiClientError(422, "VALIDATION_FAILED", "bad", undefined, {
        issues: [{ path: ["monthlyBudgetMinor"], message: "too big" }],
      }),
    );
    await u.click(screen.getByLabelText("I am 16 or older"));
    await u.click(screen.getByRole("button", { name: "Show my plan" }));
    expect(await screen.findByText("Step 2 of 3 · Money and housing")).toBeInTheDocument();
    expect(screen.getAllByRole("alert")[0]).toHaveTextContent("Some answers need another look.");
  });

  it("Back then Continue keeps earlier values", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await fillRoute(u);
    await u.type(field("Total monthly budget"), "2400");
    await u.click(screen.getByRole("button", { name: "Back" }));
    expect(field("Coming from")).toHaveValue("Chicago");
    await u.click(screen.getByRole("button", { name: "Continue" }));
    await screen.findByText("Step 2 of 3 · Money and housing");
    expect(field("Total monthly budget")).toHaveValue("2400");
  });

  it("offline: shows the banner and disables the submit button on the last step", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const u = userEvent.setup();
    await renderWizard();
    expect(screen.getByRole("alert")).toHaveTextContent("You're offline.");
    await toStep3(u);
    expect(screen.getByRole("button", { name: "Show my plan" })).toBeDisabled();
  });

  it("Enter in a field advances the current step", async () => {
    const u = userEvent.setup();
    await renderWizard();
    await u.type(field("Coming from"), "Chicago");
    await u.type(field("Moving to"), "Phoenix");
    await u.type(field("Arrival date"), "2020-01-01");
    await u.type(field("Moving to"), "{Enter}");
    expect(await screen.findByText("Step 2 of 3 · Money and housing")).toBeInTheDocument();
  });
});
