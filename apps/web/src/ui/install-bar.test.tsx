import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countSession, listenForInstallEvents } from "../lib/offline/install.js";
import { InstallBar } from "./install-bar.js";
import { ToastProvider, ToastViewport } from "./toast.js";

function setup() {
  return render(
    <ToastProvider>
      <InstallBar />
      <ToastViewport />
    </ToastProvider>,
  );
}

/** Starts the app `n` times, 31 minutes apart, so the session counter reaches `n`. */
function startSessions(n: number) {
  for (let i = 0; i < n; i++) countSession(Date.now() - (n - i) * 31 * 60_000);
}

const promptSpy = vi.fn(() => Promise.resolve());
function firePrompt(outcome: "accepted" | "dismissed" = "accepted") {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: promptSpy,
    userChoice: Promise.resolve({ outcome }),
  });
  act(() => {
    window.dispatchEvent(event);
  });
}

let listening = false;
beforeEach(() => {
  localStorage.clear();
  promptSpy.mockClear();
  if (!listening) {
    listenForInstallEvents();
    listening = true;
  }
});
afterEach(() => {
  vi.restoreAllMocks();
  Object.defineProperty(window, "matchMedia", {
    value: undefined,
    configurable: true,
    writable: true,
  });
});

describe("InstallBar (S-R2-006)", () => {
  it("AC1: shows nothing on the first session even when the browser offers a prompt", () => {
    startSessions(1);
    setup();
    firePrompt();
    expect(screen.queryByText("Install the app for offline access.")).toBeNull();
  });

  it("AC2: shows on the second session and Install calls the saved prompt", async () => {
    startSessions(2);
    setup();
    firePrompt();
    expect(screen.getByText("Install the app for offline access.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Install" }));
    expect(promptSpy).toHaveBeenCalledTimes(1);
  });

  it("AC4: Not now hides the bar and it stays away for 14 days", async () => {
    startSessions(2);
    const first = setup();
    firePrompt("dismissed");
    await userEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.queryByText("Install the app for offline access.")).toBeNull();
    first.unmount();
    setup();
    expect(screen.queryByText("Install the app for offline access.")).toBeNull();
    // 15 days later it may return.
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 15 * 24 * 60 * 60_000);
    first.unmount();
    setup();
    expect(screen.getByText("Install the app for offline access.")).toBeInTheDocument();
  });

  it("AC3: on iPhone Safari Install shows the three Home Screen steps, not a prompt", async () => {
    startSessions(2);
    // A previous test may have left a saved prompt; an install event clears it.
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
    );
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Install" }));
    expect(promptSpy).not.toHaveBeenCalled();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Tap the Share button.",
      "Choose “Add to Home Screen”.",
      "Open the app from your Home Screen.",
    ]);
  });

  it("AC5: shows nothing in standalone display mode", () => {
    startSessions(2);
    Object.defineProperty(window, "matchMedia", {
      value: () => ({ matches: true }),
      configurable: true,
      writable: true,
    });
    setup();
    firePrompt();
    expect(screen.queryByText("Install the app for offline access.")).toBeNull();
  });

  it("counts one session per 30 minutes of quiet", () => {
    const t0 = 1_000_000_000_000;
    expect(countSession(t0)).toBe(1);
    expect(countSession(t0 + 10 * 60_000)).toBe(1);
    expect(countSession(t0 + 50 * 60_000)).toBe(2);
  });

  it("thanks the person when the app finishes installing", () => {
    startSessions(2);
    setup();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Installed. You can open it from your Home Screen.",
    );
  });
});
