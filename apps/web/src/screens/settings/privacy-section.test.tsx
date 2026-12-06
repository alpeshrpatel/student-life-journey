import { ApiClientError } from "@slj/api-client";
import type { DataExport } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { ToastProvider, ToastViewport } from "../../ui/toast.js";
import { PrivacySection } from "./privacy-section.js";

const { exportMyData, deleteMyAccount, revokeSessions, signOut, downloadJson } = vi.hoisted(() => ({
  exportMyData: vi.fn<() => Promise<DataExport>>(),
  deleteMyAccount: vi.fn<() => Promise<void>>(),
  revokeSessions: vi.fn<() => Promise<unknown>>(),
  signOut: vi.fn<() => Promise<void>>(),
  downloadJson: vi.fn<(name: string, data: unknown) => void>(),
}));
vi.mock("../../lib/api.js", () => ({ api: { exportMyData, deleteMyAccount } }));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { revokeSessions, signOut } }));
vi.mock("../../lib/download.js", () => ({ downloadJson }));
vi.mock("../../lib/site-url.js", () => ({
  goToLandingPage: vi.fn(),
  SITE_URL: "https://site.test",
}));

const DATA: DataExport = {
  exportVersion: 1,
  generatedAt: "2026-12-06T10:00:00.000Z",
  account: { createdAt: null, isGuest: true, email: null },
  profile: null,
  relocation: null,
  plans: [],
  pastPlans: [],
  tasks: [],
  housingOptions: [],
  savedPlaces: [],
  conversation: null,
  messages: [],
  feedback: [],
  notifications: [],
  notes: [],
};
const fresh = () =>
  new ApiClientError(403, "FORBIDDEN", "Sign in again", "r1", { reason: "FRESH_SESSION_REQUIRED" });

function renderSection(isGuest = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <main>
          <PrivacySection isGuest={isGuest} />
        </main>
        <ToastViewport />
      </ToastProvider>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => {
  vi.clearAllMocks();
  exportMyData.mockResolvedValue(DATA);
  deleteMyAccount.mockResolvedValue(undefined);
  revokeSessions.mockResolvedValue({});
  signOut.mockResolvedValue(undefined);
});

describe("PrivacySection (S-R2-020)", () => {
  it("AC1: Download my data makes one POST and starts a .json download", async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Download my data" }));
    await waitFor(() => expect(downloadJson).toHaveBeenCalledTimes(1));
    expect(exportMyData).toHaveBeenCalledTimes(1);
    expect(downloadJson.mock.calls[0]?.[0]).toBe("landed-data-2026-12-06.json");
    expect(await screen.findByText("Your data file is ready.")).toBeTruthy();
  });

  it("a fourth download of the day explains the limit", async () => {
    exportMyData.mockRejectedValue(new ApiClientError(429, "RATE_LIMITED", "Too many", "r2"));
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Download my data" }));
    expect(await screen.findByText(/Try again tomorrow/)).toBeTruthy();
    expect(downloadJson).not.toHaveBeenCalled();
  });

  it("AC4 (negative): a stale sign-in shows the sign-in-again banner and deletes nothing", async () => {
    deleteMyAccount.mockRejectedValue(fresh());
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.type(screen.getByLabelText("Type DELETE to confirm"), "DELETE");
    await user.click(screen.getByRole("button", { name: "Delete everything" }));
    expect(await screen.findByText("For your security, sign in again to continue.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Sign in again" }));
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    expect(deleteMyAccount).toHaveBeenCalledTimes(1);
  });

  it("AC2: the delete button waits for DELETE, focus starts on Keep, Enter does not submit", async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    const confirm = screen.getByRole("button", { name: "Delete everything" });
    const keep = screen.getByRole("button", { name: "Keep my account" });
    await waitFor(() => expect(document.activeElement).toBe(keep));
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    const box = screen.getByLabelText("Type DELETE to confirm");
    await user.type(box, "delete");
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    await user.clear(box);
    await user.type(box, "DELETE{Enter}");
    expect(deleteMyAccount).not.toHaveBeenCalled();
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
  });

  it("AC3: a confirmed deletion sends one request, clears caches and offers a fresh start", async () => {
    localStorage.setItem("slj.something", "x");
    localStorage.setItem("other", "y");
    const user = userEvent.setup();
    const client = renderSection();
    client.setQueryData(["tasks"], { tasks: [] });
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.type(screen.getByLabelText("Type DELETE to confirm"), "DELETE");
    await user.click(screen.getByRole("button", { name: "Delete everything" }));
    expect(await screen.findByText("Your account has been deleted.")).toBeTruthy();
    expect(deleteMyAccount).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(["tasks"])).toBeUndefined();
    expect(localStorage.getItem("slj.something")).toBeNull();
    expect(localStorage.getItem("other")).toBe("y");
    expect(screen.getByRole("button", { name: "Start again" })).toBeTruthy();
  });

  it("AC5 (negative): a server error keeps the dialog open with the failure text", async () => {
    deleteMyAccount.mockRejectedValue(new ApiClientError(500, "INTERNAL", "Boom", "r3"));
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.type(screen.getByLabelText("Type DELETE to confirm"), "DELETE");
    await user.click(screen.getByRole("button", { name: "Delete everything" }));
    expect(
      await screen.findByText("We couldn't delete your account. Nothing was removed. Try again."),
    ).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("closing the dialog clears what was typed", async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await user.type(screen.getByLabelText("Type DELETE to confirm"), "DEL");
    await user.click(screen.getByRole("button", { name: "Keep my account" }));
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    expect(screen.getByLabelText<HTMLInputElement>("Type DELETE to confirm").value).toBe("");
  });

  it("AC6: Sign out everywhere needs a second click, then revokes every session", async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Sign out everywhere" }));
    expect(revokeSessions).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Yes, sign out everywhere" }));
    await waitFor(() => expect(revokeSessions).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(signOut).toHaveBeenCalled());
  });

  it("guests are not offered Sign out everywhere (it would lose their only copy)", () => {
    renderSection(true);
    expect(screen.queryByRole("button", { name: "Sign out everywhere" })).toBeNull();
    expect(screen.getByRole("button", { name: "Download my data" })).toBeTruthy();
  });

  it("AC7: no axe violations, with the dialog open too", async () => {
    const user = userEvent.setup();
    renderSection();
    await expectNoAxeViolations(document.body);
    await user.click(screen.getByRole("button", { name: "Delete my account" }));
    await expectNoAxeViolations(document.body);
  });
});
