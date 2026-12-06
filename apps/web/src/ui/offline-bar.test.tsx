import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { OfflineBar } from "./offline-bar.js";

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, configurable: true });
  act(() => {
    window.dispatchEvent(new Event(value ? "online" : "offline"));
  });
}

function setup(client = new QueryClient()) {
  return render(
    <QueryClientProvider client={client}>
      <OfflineBar />
    </QueryClientProvider>,
  );
}

describe("OfflineBar (S-R2-005)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    setOnline(true);
    vi.useRealTimers();
  });

  it("AC1: says nothing online, then announces once after a second offline", () => {
    setup();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    setOnline(false);
    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole("status")).toHaveTextContent("Offline — showing saved data.");
  });

  it("does not flash for a connection that comes straight back", () => {
    setup();
    setOnline(false);
    act(() => vi.advanceTimersByTime(400));
    setOnline(true);
    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("says how old the saved data is when it knows", () => {
    const client = new QueryClient();
    client.setQueryData(["dashboard"], { score: 1 }, { updatedAt: Date.now() - 3 * 60 * 60_000 });
    setup(client);
    setOnline(false);
    act(() => vi.advanceTimersByTime(1_100));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Offline — showing saved data from 3 hours ago.",
    );
  });

  it("AC6: has no accessibility violations while offline", async () => {
    vi.useRealTimers();
    const { container } = setup();
    setOnline(false);
    await screen.findByText(/Offline — showing saved data/, undefined, { timeout: 2_000 });
    await expectNoAxeViolations(container);
  });
});
