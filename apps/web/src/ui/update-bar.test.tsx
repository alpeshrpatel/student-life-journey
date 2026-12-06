import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetUpdateState, startServiceWorker } from "../lib/offline/service-worker.js";
import { UpdateBar } from "./update-bar.js";

afterEach(() => resetUpdateState());

describe("UpdateBar (S-R2-002)", () => {
  it("stays hidden until a new version is waiting, then offers Reload", async () => {
    let needRefresh: () => void = vi.fn();
    const updateSW = vi.fn(() => Promise.resolve());
    const worker = startServiceWorker((options) => {
      needRefresh = options.onNeedRefresh;
      return updateSW;
    });
    render(<UpdateBar />);
    expect(screen.queryByText("A new version is ready.")).toBeNull();

    act(() => needRefresh());
    expect(screen.getByRole("status")).toHaveTextContent("A new version is ready.");
    await userEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(updateSW).toHaveBeenCalledWith(true);
    worker.stop();
  });

  it("Later hides the bar", async () => {
    let needRefresh: () => void = vi.fn();
    const worker = startServiceWorker((options) => {
      needRefresh = options.onNeedRefresh;
      return () => Promise.resolve();
    });
    render(<UpdateBar />);
    act(() => needRefresh());
    await userEvent.click(screen.getByRole("button", { name: "Later" }));
    expect(screen.queryByText("A new version is ready.")).toBeNull();
    worker.stop();
  });

  it("checks for a new version every hour while the tab is visible", () => {
    vi.useFakeTimers();
    const update = vi.fn(() => Promise.resolve());
    const worker = startServiceWorker((options) => {
      options.onRegisteredSW("/sw.js", { update } as unknown as ServiceWorkerRegistration);
      return () => Promise.resolve();
    });
    vi.advanceTimersByTime(60 * 60_000);
    expect(update).toHaveBeenCalledTimes(1);
    worker.stop();
    vi.advanceTimersByTime(60 * 60_000);
    expect(update).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
