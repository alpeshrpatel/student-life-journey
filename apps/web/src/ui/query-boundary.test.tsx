import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { QueryBoundary } from "./query-boundary.js";

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", { value, configurable: true });
  act(() => {
    window.dispatchEvent(new Event(value ? "online" : "offline"));
  });
}
afterEach(() => setOnline(true));

const pending = { data: undefined, isPending: true, isError: false, refetch: () => undefined };

describe("QueryBoundary offline (S-R2-005)", () => {
  it("AC5: a screen that never loaded shows the offline block, not an endless skeleton", async () => {
    setOnline(false);
    const { container } = render(
      <QueryBoundary query={pending} skeleton={<div>skeleton</div>} errorTitle="Error">
        {() => <div>data</div>}
      </QueryBoundary>,
    );
    expect(screen.getByText("You're offline.")).toBeInTheDocument();
    expect(
      screen.getByText("Open this screen once while connected to save it for later."),
    ).toBeInTheDocument();
    expect(screen.queryByText("skeleton")).toBeNull();
    await expectNoAxeViolations(container);
  });

  it("still shows saved data while offline", () => {
    setOnline(false);
    render(
      <QueryBoundary
        query={{ ...pending, data: "saved", isPending: false }}
        skeleton={null}
        errorTitle="Error"
      >
        {(data) => <div>{data}</div>}
      </QueryBoundary>,
    );
    expect(screen.getByText("saved")).toBeInTheDocument();
  });

  it("shows the skeleton while loading online", () => {
    render(
      <QueryBoundary query={pending} skeleton={<div>skeleton</div>} errorTitle="Error">
        {() => <div>data</div>}
      </QueryBoundary>,
    );
    expect(screen.getByText("skeleton")).toBeInTheDocument();
  });
});
