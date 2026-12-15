import { ApiClientError } from "@slj/api-client";
import type {
  DashboardResponse,
  MeResponse,
  OnboardingRequestInput,
  RelocationResponse,
} from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../../app/router.js";
import { SessionProvider } from "../../app/session.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import { aLegal, aProfile } from "../../test/profile.js";
import { ToastProvider } from "../../ui/toast.js";

const { me, completeOnboarding, updateMe, getRelocation } = vi.hoisted(() => ({
  me: vi.fn<() => Promise<MeResponse>>(),
  updateMe: vi.fn<(body: object) => Promise<MeResponse>>(),
  completeOnboarding: vi.fn<(body: OnboardingRequestInput) => Promise<RelocationResponse>>(),
  getRelocation: vi.fn<() => Promise<RelocationResponse>>(),
}));

const DASHBOARD: DashboardResponse = {
  greetingName: "Amar",
  origin: "India",
  destination: "Toronto, Canada",
  arrivalDate: "2027-04-19",
  arrivalTime: null,
  daysUntilArrival: 135,
  housingStatus: "SEARCHING",
  housingBudgetMinor: null,
  currency: "CAD",
  topPriorities: [],
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  openTaskCount: 14,
  doneTaskCount: 0,
  nextAction: { taskId: "t_1", title: "Check your passport dates", reason: null, screen: "tasks" },
  readiness: null,
};

vi.mock("../../lib/api.js", () => ({
  api: {
    me,
    completeOnboarding,
    updateMe,
    getRelocation,
    autocompleteCity: () => Promise.resolve({ suggestions: [] }),
    config: () =>
      Promise.resolve({
        flags: {},
        minClientVersion: "0.0.0",
        legal: { privacyVersion: "2026-11-beta", termsVersion: "2026-11-beta" },
        signIn: { google: false },
      }),
    dashboard: () => Promise.resolve(DASHBOARD),
  },
}));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

const user = {
  id: "u_1",
  email: "guest@anonymous.invalid",
  name: null,
  image: null,
  isGuest: true,
};
const INTAKE = {
  purpose: "STUDY",
  work: "STUDENT",
  companions: "SOLO",
  takeoff: "3_6_MONTHS",
  fund: "NOT_SURE",
  arrivalEstimated: true,
} as const;
const RELOCATION: RelocationResponse = {
  origin: "India",
  destination: "Toronto, Canada",
  arrivalDate: "2027-04-19",
  arrivalTime: null,
  monthlyBudgetMinor: null,
  housingStatus: "SEARCHING",
  housingBudgetMinor: null,
  transportPrefs: ["PUBLIC_TRANSIT"],
  homeLabel: null,
  intake: INTAKE,
  currency: "CAD",
  onboardingCompletedAt: "2026-12-05T10:00:00.000Z",
};

async function renderFlow(entry = "/onboarding") {
  const router = createMemoryRouter(routes, { initialEntries: [entry] });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SessionProvider>
          <RouterProvider router={router} />
        </SessionProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: "Where's your next chapter?" });
  return { router, view };
}

const tile = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });
const option = (name: string) => screen.getByRole("button", { name });

/** India to Toronto, Canada, then on to the first question. */
async function pickRoute(u: UserEvent) {
  await u.click(tile("India"));
  await u.click(tile("Canada"));
  await u.click(await screen.findByRole("button", { name: /^Toronto/ }));
  await u.click(screen.getByRole("button", { name: "Next: a few quick questions" }));
  await screen.findByRole("heading", { name: "What's driving your move?" });
}

async function answerAll(u: UserEvent) {
  await u.click(option("Education"));
  await u.click(await screen.findByRole("button", { name: "Full-time student" }));
  await u.click(await screen.findByRole("button", { name: "Solo mission" }));
  await u.click(await screen.findByRole("button", { name: "3 – 6 months" }));
  await u.click(await screen.findByRole("button", { name: "Not sure yet" }));
  await screen.findByRole("heading", { name: "Who's this plan for?" });
}

describe("Start flow", () => {
  beforeEach(() => {
    me.mockReset();
    completeOnboarding.mockReset();
    updateMe.mockReset();
    getRelocation.mockReset();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/");
    me.mockResolvedValue({ user, onboarded: false, profile: aProfile, legal: aLegal });
    updateMe.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
    getRelocation.mockResolvedValue(RELOCATION);
  });
  afterEach(() => {
    // Unmount first so a flow still running cannot write its draft into the next test.
    cleanup();
    vi.restoreAllMocks();
  });

  it("route, five questions and a name and email send one request, then show the plan-ready screen", async () => {
    const u = userEvent.setup();
    const { router } = await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    await u.type(screen.getByLabelText("Your first name (optional)"), "Amar");
    await u.type(screen.getByLabelText("Email (optional)"), "amar@example.com");
    completeOnboarding.mockImplementation(() => {
      me.mockResolvedValue({
        user,
        onboarded: true,
        profile: { ...aProfile, displayName: "Amar", contactEmail: "amar@example.com" },
        legal: aLegal,
      });
      return Promise.resolve(RELOCATION);
    });
    await u.click(screen.getByRole("button", { name: "Build my plan" }));

    expect(
      await screen.findByRole("heading", { name: "Amar, your plan is ready" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/welcome");
    expect(completeOnboarding).toHaveBeenCalledTimes(1);
    const body = completeOnboarding.mock.calls[0]?.[0];
    expect(body).toMatchObject({
      origin: "India",
      destination: "Toronto, Canada",
      monthlyBudgetMinor: null,
      housingBudgetMinor: null,
      housingStatus: "SEARCHING",
      acceptedTermsVersion: "2026-11-beta",
      intake: INTAKE,
    });
    expect(body?.arrivalDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(updateMe).toHaveBeenCalledWith({
      currency: "CAD",
      displayName: "Amar",
      contactEmail: "amar@example.com",
    });
    // The plan-ready screen: countdown, task count, first step and the answers it used.
    expect(screen.getByText("135")).toBeInTheDocument();
    expect(screen.getByText("14")).toBeInTheDocument();
    expect(screen.getByText("Check your passport dates")).toBeInTheDocument();
    expect(await screen.findByText("Full-time student")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open my dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  });

  it("the boarding pass fills in with airport codes as the route is chosen", async () => {
    const u = userEvent.setup();
    await renderFlow();
    const pass = screen.getByRole("complementary", { name: "Your move so far" });
    await u.click(tile("India"));
    expect(within(pass).getByText("DEL")).toBeInTheDocument();
    await u.click(tile("Canada"));
    await u.click(await screen.findByRole("button", { name: /^Toronto/ }));
    expect(within(pass).getByText("YYZ")).toBeInTheDocument();
  });

  it("a place outside the tiles can be typed under Somewhere else", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await u.click(screen.getByText("Leaving somewhere else?"));
    await u.type(screen.getByLabelText("The city or country you're leaving"), "Lagos, Nigeria");
    await u.click(screen.getByRole("button", { name: /^To/ }));
    await u.click(tile("Germany"));
    await u.click(screen.getByRole("button", { name: "Next: a few quick questions" }));
    await answerAll(u);
    completeOnboarding.mockResolvedValue(RELOCATION);
    await u.click(screen.getByRole("button", { name: "Build my plan" }));
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({ origin: "Lagos, Nigeria", destination: "Germany" }),
    );
  });

  it("Next stays disabled until both ends are chosen", async () => {
    const u = userEvent.setup();
    await renderFlow();
    const next = screen.getByRole("button", { name: "Next: a few quick questions" });
    expect(next).toBeDisabled();
    await u.click(tile("India"));
    expect(next).toBeDisabled();
    await u.click(tile("Canada"));
    expect(next).toBeEnabled();
  });

  it("Edit in Your answers goes back to that question and returns to the last step", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    await u.click(screen.getByRole("button", { name: "Edit: Who's on this journey with you?" }));
    expect(
      await screen.findByRole("heading", { name: "Who's on this journey with you?" }),
    ).toHaveFocus();
    expect(option("Solo mission")).toHaveAttribute("aria-pressed", "true");
    await u.click(option("With my partner"));
    await screen.findByRole("heading", { name: "Who's this plan for?" });
    completeOnboarding.mockResolvedValue(RELOCATION);
    await u.click(screen.getByRole("button", { name: "Build my plan" }));
    expect(completeOnboarding.mock.calls[0]?.[0].intake?.companions).toBe("PARTNER");
  });

  it("I know my date asks for it and sends it as exact", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await u.click(option("Education"));
    await u.click(await screen.findByRole("button", { name: "Full-time student" }));
    await u.click(await screen.findByRole("button", { name: "Solo mission" }));
    await u.click(await screen.findByRole("button", { name: "I know my date" }));
    const continueButton = screen.getByRole("button", { name: "Continue" });
    expect(continueButton).toBeDisabled();
    await u.type(screen.getByLabelText("Arrival date in Canada"), "2027-01-10");
    await u.click(continueButton);
    await u.click(await screen.findByRole("button", { name: "Under $5,000" }));
    completeOnboarding.mockResolvedValue(RELOCATION);
    await u.click(await screen.findByRole("button", { name: "Build my plan" }));
    const body = completeOnboarding.mock.calls[0]?.[0];
    expect(body?.arrivalDate).toBe("2027-01-10");
    expect(body?.intake).toMatchObject({
      takeoff: "KNOWN_DATE",
      fund: "UNDER_5K",
      arrivalEstimated: false,
    });
  });

  it("a wrong email or a missing age box shows the message and sends nothing", async () => {
    me.mockResolvedValue({
      user,
      onboarded: false,
      profile: aProfile,
      legal: { ageConfirmed: false, needsAcceptance: true },
    });
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    await u.type(screen.getByLabelText("Email (optional)"), "amar@");
    await u.click(screen.getByRole("button", { name: "Build my plan" }));
    expect(
      screen.getByText("That email doesn't look right. Check it or leave it empty."),
    ).toBeInTheDocument();
    expect(screen.getByText("Confirm that you are 16 or older to continue.")).toBeInTheDocument();
    // One alert next to the button, and focus moves to the box that is missing.
    expect(screen.getByText('Tick "I am 16 or older" above to build your plan.')).toHaveAttribute(
      "role",
      "alert",
    );
    await vi.waitFor(() => expect(screen.getByLabelText("I am 16 or older")).toHaveFocus());
    expect(completeOnboarding).not.toHaveBeenCalled();
  });

  it("name and email are optional: without them only the currency is saved", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    completeOnboarding.mockImplementation(() => {
      me.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
      return Promise.resolve(RELOCATION);
    });
    await u.click(screen.getByRole("button", { name: "Build my plan" }));
    expect(await screen.findByRole("heading", { name: /your plan is ready/ })).toBeInTheDocument();
    expect(updateMe).toHaveBeenCalledWith({ currency: "CAD" });
  });

  it("Continue without email drops a typed email and sends the plan", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    await u.type(screen.getByLabelText("Your first name (optional)"), "Amar");
    await u.type(screen.getByLabelText("Email (optional)"), "amar@");
    completeOnboarding.mockImplementation(() => {
      me.mockResolvedValue({ user, onboarded: true, profile: aProfile, legal: aLegal });
      return Promise.resolve(RELOCATION);
    });
    await u.click(screen.getByRole("button", { name: "Continue without email" }));
    await vi.waitFor(() =>
      expect(updateMe).toHaveBeenCalledWith({ currency: "CAD", displayName: "Amar" }),
    );
    expect(completeOnboarding).toHaveBeenCalledTimes(1);
  });

  it("a link from the website prefills the route", async () => {
    await renderFlow("/onboarding?from=Pune&to=Toronto");
    expect(tile("India")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /^From ?India$/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^To ?Toronto, Canada$/ })).toBeInTheDocument();
  });

  it("answers survive leaving for the Terms page and coming back", async () => {
    const u = userEvent.setup();
    const { router } = await renderFlow();
    await pickRoute(u);
    await u.click(option("Education"));
    await screen.findByRole("heading", { name: "What's your work situation?" });
    await act(() => router.navigate("/legal/terms"));
    await act(() => router.navigate("/onboarding"));
    expect(
      await screen.findByRole("heading", { name: "What's your work situation?" }),
    ).toBeInTheDocument();
    const answers = screen.getByRole("region", { name: "Your answers" });
    expect(within(answers).getByText("Education")).toBeInTheDocument();
  });

  it("the browser back button returns to the previous question", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await u.click(option("Education"));
    await screen.findByRole("heading", { name: "What's your work situation?" });
    await act(async () => {
      window.history.back();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(
      await screen.findByRole("heading", { name: "What's driving your move?" }),
    ).toBeInTheDocument();
  });

  it("Back on the last step goes back without sending the plan", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    await u.click(screen.getByRole("button", { name: "Back" }));
    expect(
      await screen.findByRole("heading", { name: "How much have you set aside for the move?" }),
    ).toBeInTheDocument();
    expect(completeOnboarding).not.toHaveBeenCalled();
  });

  it("an API failure shows the banner and keeps every answer", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    await u.type(screen.getByLabelText("Your first name (optional)"), "Amar");
    completeOnboarding.mockRejectedValue(new ApiClientError(500, "INTERNAL", "boom"));
    await u.click(screen.getByRole("button", { name: "Build my plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't save that.");
    expect(screen.getByLabelText("Your first name (optional)")).toHaveValue("Amar");
  });

  it("a 422 on the route sends the person back to the route", async () => {
    const u = userEvent.setup();
    await renderFlow();
    await pickRoute(u);
    await answerAll(u);
    completeOnboarding.mockRejectedValue(
      new ApiClientError(422, "VALIDATION_FAILED", "bad", undefined, {
        issues: [{ path: ["destination"] }],
      }),
    );
    await u.click(screen.getByRole("button", { name: "Build my plan" }));
    expect(
      await screen.findByRole("heading", { name: "Where's your next chapter?" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Some answers need another look.");
  });

  it("has no axe violations on the route, a question and the last step", async () => {
    const u = userEvent.setup();
    const { view } = await renderFlow();
    await expectNoAxeViolations(view.container);
    await pickRoute(u);
    await expectNoAxeViolations(view.container);
    await answerAll(u);
    await expectNoAxeViolations(view.container);
  });
});
