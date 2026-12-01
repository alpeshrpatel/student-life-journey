import type { ConfigResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignInScreen } from "./signin-screen.js";

const { config, social } = vi.hoisted(() => ({
  config: vi.fn<() => Promise<ConfigResponse>>(),
  social: vi.fn<(options: unknown) => Promise<{ error: unknown }>>(),
}));

vi.mock("../../lib/api.js", () => ({ api: { config } }));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signIn: { social } } }));

const ERROR = "Sign-in didn't finish. Nothing was saved — try again.";
const OFFLINE = "You're offline. Connect to sign in.";
const CLOSED =
  "We're letting people in gradually. Leave your email on our site and we'll invite you.";

const configWith = (signupsOpen: boolean): ConfigResponse => ({
  flags: { signupsOpen },
  minClientVersion: "0.0.0",
  legal: { privacyVersion: "1", termsVersion: "1" },
});

function renderScreen(path = "/signin") {
  const router = createMemoryRouter([{ path: "/signin", element: <SignInScreen /> }], {
    initialEntries: [path],
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

const googleButton = () => screen.getByRole("button", { name: "Continue with Google" });

describe("SignInScreen", () => {
  beforeEach(() => {
    config.mockReset();
    social.mockReset();
    config.mockResolvedValue(configWith(true));
    social.mockResolvedValue({ error: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("has exactly one h1", () => {
    renderScreen();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the Google mark without changing the button's name", () => {
    renderScreen();
    expect(googleButton().querySelector("img")).toHaveAttribute("src", "/google-g.svg");
  });

  it("AC1: starts Google sign-in once with callback /", async () => {
    renderScreen();
    await userEvent.dblClick(googleButton());
    expect(social).toHaveBeenCalledTimes(1);
    expect(social).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/",
      errorCallbackURL: "/signin",
    });
  });

  it("AC2: while pending the button is disabled and reads Opening Google…", async () => {
    social.mockReturnValue(new Promise(() => undefined));
    renderScreen();
    await userEvent.click(googleButton());
    expect(screen.getByRole("button", { name: "Opening Google…" })).toBeDisabled();
  });

  it("AC3: a rejected call shows the error and enables the button again", async () => {
    social.mockRejectedValue(new Error("network"));
    renderScreen();
    await userEvent.click(googleButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(ERROR);
    expect(googleButton()).toBeEnabled();
  });

  it("shows the error when the call resolves with an error", async () => {
    social.mockResolvedValue({ error: { status: 500 } });
    renderScreen();
    await userEvent.click(googleButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(ERROR);
    expect(googleButton()).toBeEnabled();
  });

  it("shows the error after a failed callback (?error=…)", () => {
    renderScreen("/signin?error=access_denied");
    expect(screen.getByRole("alert")).toHaveTextContent(ERROR);
  });

  it("AC4: offline shows the banner and disables the button", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    renderScreen();
    expect(screen.getByRole("alert")).toHaveTextContent(OFFLINE);
    expect(googleButton()).toBeDisabled();
  });

  it("shows the closed message when sign-ups are closed and keeps sign-in usable", async () => {
    config.mockResolvedValue(configWith(false));
    renderScreen();
    expect(await screen.findByText(CLOSED)).toBeInTheDocument();
    expect(googleButton()).toBeEnabled();
  });

  it("hides the closed message when sign-ups are open", async () => {
    renderScreen();
    await vi.waitFor(() => expect(config).toHaveBeenCalled());
    expect(screen.queryByText(CLOSED)).not.toBeInTheDocument();
  });
});
