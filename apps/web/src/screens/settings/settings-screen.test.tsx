import { ApiClientError } from "@slj/api-client";
import type {
  MeResponse,
  RelocationResponse,
  UpdateMeRequest,
  UpdateRelocationRequest,
} from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { aLegal, aProfile } from "../../test/profile.js";
import { ToastProvider, ToastViewport } from "../../ui/toast.js";
import { SettingsScreen } from "./settings-screen.js";

const { me, getRelocation, updateRelocation, updateMe, signOut, goToLandingPage } = vi.hoisted(
  () => ({
    me: vi.fn<() => Promise<MeResponse>>(),
    getRelocation: vi.fn<() => Promise<RelocationResponse>>(),
    updateRelocation: vi.fn<(b: UpdateRelocationRequest) => Promise<RelocationResponse>>(),
    updateMe: vi.fn<(b: UpdateMeRequest) => Promise<MeResponse>>(),
    signOut: vi.fn<() => Promise<void>>(),
    goToLandingPage: vi.fn<() => void>(),
  }),
);
vi.mock("../../lib/api.js", () => ({
  api: {
    me,
    getRelocation,
    updateRelocation,
    updateMe,
    listPastPlans: () => Promise.resolve({ plans: [] }),
    autocompleteCity: () => Promise.resolve({ suggestions: [] }),
  },
}));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signOut } }));
vi.mock("../../lib/site-url.js", () => ({ goToLandingPage, SITE_URL: "https://site.test" }));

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
  intake: null,
  currency: "USD",
  onboardingCompletedAt: "2026-11-01T10:00:00.000Z",
};
const ME: MeResponse = { user, onboarded: true, profile: aProfile, legal: aLegal };

async function renderScreen(entry = "/settings") {
  const router = createMemoryRouter(
    [
      {
        path: "/settings",
        element: (
          <main>
            <SettingsScreen />
          </main>
        ),
      },
      { path: "/other", element: <p>Other page</p> },
    ],
    { initialEntries: [entry] },
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <RouterProvider router={router} />
        <ToastViewport />
      </ToastProvider>
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: "Relocation" });
  return { router, client };
}

const field = (name: string) => screen.getByLabelText(name, { exact: false });
const save = () => screen.getByRole("button", { name: "Save changes" });

describe("SettingsScreen (S-R1-081)", () => {
  beforeEach(() => {
    for (const m of [me, getRelocation, updateRelocation, updateMe, signOut, goToLandingPage]) {
      m.mockReset();
    }
    me.mockResolvedValue(ME);
    getRelocation.mockResolvedValue(RELOCATION);
    updateRelocation.mockResolvedValue(RELOCATION);
    updateMe.mockResolvedValue(ME);
    signOut.mockResolvedValue(undefined);
  });

  it("open access: a guest sees a guest note instead of an email, and no sign-out", async () => {
    me.mockResolvedValue({
      ...ME,
      user: { ...user, email: "temp-x@guest.landed.invalid", name: null, isGuest: true },
    });
    await renderScreen();
    expect(screen.getByText(/You're using Landed without an account/)).toBeInTheDocument();
    expect(screen.queryByText("temp-x@guest.landed.invalid")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
  });

  it("AC3: a pristine form has Save changes disabled", async () => {
    await renderScreen();
    expect(save()).toBeDisabled();
    expect(field("Total monthly budget")).toHaveValue("2400");
    expect(field("Monthly housing budget")).toHaveValue("1250");
    expect(screen.getByText("alex@example.com")).toBeInTheDocument();
  });

  it("AC1: a new arrival date sends one PATCH /relocation with only that field and invalidates the plan queries", async () => {
    const u = userEvent.setup();
    const { client } = await renderScreen();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const date = field("Arrival date");
    await u.clear(date);
    await u.type(date, "2026-12-01");
    expect(save()).toBeEnabled();
    await u.click(save());
    expect(updateRelocation).toHaveBeenCalledTimes(1);
    expect(updateRelocation).toHaveBeenCalledWith({ arrivalDate: "2026-12-01" });
    expect(updateMe).not.toHaveBeenCalled();
    expect(await screen.findByText("Saved. Your plan is updating.")).toBeInTheDocument();
    const keys = invalidate.mock.calls.map((c) => (c[0]?.queryKey as string[] | undefined)?.[0]);
    expect(keys).toEqual(expect.arrayContaining(["dashboard", "plan", "tasks"]));
    expect(save()).toBeDisabled();
  });

  it("AC2: changing only the units sends one PATCH /me and the plain toast", async () => {
    const u = userEvent.setup();
    await renderScreen();
    await u.click(screen.getByRole("radio", { name: "Imperial" }));
    await u.click(save());
    expect(updateMe).toHaveBeenCalledTimes(1);
    expect(updateMe).toHaveBeenCalledWith({ units: "imperial" });
    expect(updateRelocation).not.toHaveBeenCalled();
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
  });

  it("the name and the analytics box go to the profile", async () => {
    const u = userEvent.setup();
    await renderScreen();
    await u.type(field("Name"), "Alex");
    await u.click(screen.getByLabelText("Help improve the app with anonymous usage statistics"));
    await u.click(save());
    expect(updateMe).toHaveBeenCalledWith({ displayName: "Alex", analyticsConsent: "granted" });
  });

  it("switching to Still searching may leave the housing budget empty (the Housing screen asks)", async () => {
    const u = userEvent.setup();
    getRelocation.mockResolvedValue({
      ...RELOCATION,
      housingStatus: "SECURED",
      housingBudgetMinor: null,
    });
    await renderScreen();
    expect(screen.queryByLabelText("Monthly housing budget", { exact: false })).toBeNull();
    await u.click(screen.getByRole("radio", { name: "Still searching" }));
    await u.click(save());
    await vi.waitFor(() =>
      expect(updateRelocation).toHaveBeenCalledWith(
        expect.objectContaining({ housingStatus: "SEARCHING", housingBudgetMinor: null }),
      ),
    );
    expect(screen.queryByText("A rough housing budget is fine.")).toBeNull();
  });

  it("Already secured clears the housing budget and sends status and null together", async () => {
    const u = userEvent.setup();
    await renderScreen();
    await u.click(screen.getByRole("radio", { name: "Already secured" }));
    expect(screen.queryByLabelText("Monthly housing budget", { exact: false })).toBeNull();
    await u.click(save());
    expect(updateRelocation).toHaveBeenCalledWith({
      housingStatus: "SECURED",
      housingBudgetMinor: null,
    });
    expect(await screen.findByText("Saved. Your plan is updating.")).toBeInTheDocument();
  });

  it("clearing the monthly budget sends null; a home area is sent trimmed", async () => {
    const u = userEvent.setup();
    await renderScreen();
    await u.clear(field("Total monthly budget"));
    await u.type(field("Home area"), "  Downtown Phoenix ");
    await u.click(save());
    expect(updateRelocation).toHaveBeenCalledWith({
      monthlyBudgetMinor: null,
      homeLabel: "Downtown Phoenix",
    });
  });

  it("AC5: when the profile PATCH fails after the relocation PATCH, it says what was saved and keeps the rest dirty", async () => {
    const u = userEvent.setup();
    updateMe.mockRejectedValue(new ApiClientError(500, "INTERNAL", "boom"));
    await renderScreen();
    const date = field("Arrival date");
    await u.clear(date);
    await u.type(date, "2026-12-01");
    await u.click(screen.getByRole("radio", { name: "Imperial" }));
    await u.click(save());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Relocation details saved. Preferences were not — try again.",
    );
    expect(save()).toBeEnabled();
    updateMe.mockResolvedValue(ME);
    await u.click(save());
    expect(updateRelocation).toHaveBeenCalledTimes(1);
    expect(updateMe).toHaveBeenCalledTimes(2);
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
  });

  it("a failed save keeps the form values and says so", async () => {
    const u = userEvent.setup();
    updateRelocation.mockRejectedValue(new ApiClientError(500, "INTERNAL", "boom"));
    await renderScreen();
    const date = field("Arrival date");
    await u.clear(date);
    await u.type(date, "2026-12-01");
    await u.click(save());
    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't save that. Try again.");
    expect(field("Arrival date")).toHaveValue("2026-12-01");
  });

  it("a 422 puts the message on the field the server named", async () => {
    const u = userEvent.setup();
    updateRelocation.mockRejectedValue(
      new ApiClientError(422, "VALIDATION_FAILED", "bad", undefined, {
        issues: [{ path: ["monthlyBudgetMinor"], message: "too big" }],
      }),
    );
    await renderScreen();
    await u.type(field("Total monthly budget"), "1");
    await u.click(save());
    expect(await screen.findAllByText("Some answers need another look.")).not.toHaveLength(0);
    expect(field("Total monthly budget")).toHaveAttribute("aria-invalid", "true");
  });

  it("changing the currency shows the notice before saving", async () => {
    const u = userEvent.setup();
    await renderScreen();
    expect(screen.queryByText(/Nothing is converted/)).toBeNull();
    await u.selectOptions(field("Currency"), "EUR");
    expect(screen.getByText(/Nothing is converted/)).toBeInTheDocument();
    await u.click(save());
    expect(updateMe).toHaveBeenCalledWith({ currency: "EUR" });
  });

  it("AC6: Sign out ends the session, empties the cache and leaves the app", async () => {
    const u = userEvent.setup();
    const { client } = await renderScreen();
    // Mounted screens start fetching again the moment the cache is emptied, so watch the call.
    const clear = vi.spyOn(client, "clear");
    await u.click(screen.getByRole("button", { name: "Sign out" }));
    await vi.waitFor(() => expect(goToLandingPage).toHaveBeenCalledTimes(1));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it("AC7: every section has an h2 and axe reports no violations", async () => {
    await renderScreen();
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      "Account",
      "Relocation",
      "Housing",
      "Getting around",
      "Preferences",
      "Past plans",
      "Help us improve",
      "Privacy and your data",
    ]);
    await expectNoAxeViolations(document.body);
  });

  it("coming back from Google with an account says the plan is saved, once", async () => {
    const { router } = await renderScreen("/settings?saved=1");
    expect(await screen.findByText("Your plan is saved to your account.")).toBeTruthy();
    await waitFor(() => expect(router.state.location.search).toBe(""));
  });

  it("leaving with unsaved changes shows the banner; Keep editing stays, Discard leaves", async () => {
    const u = userEvent.setup();
    const { router } = await renderScreen();
    await u.type(field("Home area"), "Downtown");
    await act(() => router.navigate("/other"));
    expect(await screen.findByText("You have unsaved changes.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/settings");
    await u.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByText("You have unsaved changes.")).toBeNull();
    await act(() => router.navigate("/other"));
    await u.click(await screen.findByRole("button", { name: "Discard" }));
    expect(await screen.findByText("Other page")).toBeInTheDocument();
  });

  it("offline: the fields are read-only and Save is off", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await renderScreen();
    expect(screen.getByText("Offline — changes need a connection.")).toBeInTheDocument();
    expect(field("Arrival date")).toBeDisabled();
    expect(save()).toBeDisabled();
  });

  it("shows the links and the app version", async () => {
    await renderScreen();
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/legal/privacy");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/legal/terms");
    expect(screen.getByText(/^Version /)).toBeInTheDocument();
  });

  it("a load failure offers Try again", async () => {
    getRelocation.mockRejectedValueOnce(new ApiClientError(500, "INTERNAL", "boom"));
    const router = createMemoryRouter([{ path: "/settings", element: <SettingsScreen /> }], {
      initialEntries: ["/settings"],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByText("We couldn't load your settings.")).toBeInTheDocument();
  });
});
