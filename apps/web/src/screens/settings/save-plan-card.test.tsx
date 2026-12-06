import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { SavePlanCard } from "./save-plan-card.js";

const { config, social } = vi.hoisted(() => ({
  config: vi.fn(),
  social: vi.fn(),
}));
vi.mock("../../lib/api.js", () => ({ api: { config } }));
vi.mock("../../lib/auth-client.js", () => ({ authClient: { signIn: { social } } }));

const CONFIG = (google: boolean) => ({
  flags: {},
  minClientVersion: "0.0.0",
  legal: { privacyVersion: "p", termsVersion: "t" },
  signIn: { google },
});

function renderCard(isGuest: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <main>
        <SavePlanCard isGuest={isGuest} />
      </main>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  config.mockResolvedValue(CONFIG(true));
  social.mockResolvedValue({ data: {}, error: null });
});

describe("SavePlanCard (S-R2-060)", () => {
  it("offers Save with Google to a guest and starts Google sign-in coming back to Settings", async () => {
    const user = userEvent.setup();
    renderCard(true);
    await user.click(await screen.findByRole("button", { name: "Save with Google" }));
    expect(social).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/settings?saved=1",
    });
  });

  it("is not shown to someone who has an account", async () => {
    renderCard(false);
    await waitFor(() => expect(config).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Save with Google" })).toBeNull();
  });

  it("is not shown where Google sign-in is off", async () => {
    config.mockResolvedValue(CONFIG(false));
    renderCard(true);
    await waitFor(() => expect(config).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Save with Google" })).toBeNull();
  });

  it("says so when Google could not be started, and lets the person retry", async () => {
    social.mockResolvedValueOnce({ data: null, error: { message: "nope" } });
    const user = userEvent.setup();
    renderCard(true);
    await user.click(await screen.findByRole("button", { name: "Save with Google" }));
    expect(await screen.findByText("We couldn't start Google sign-in. Try again.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Save with Google" }));
    expect(social).toHaveBeenCalledTimes(2);
  });

  it("has no axe violations", async () => {
    renderCard(true);
    await screen.findByRole("button", { name: "Save with Google" });
    await expectNoAxeViolations(document.body);
  });
});
