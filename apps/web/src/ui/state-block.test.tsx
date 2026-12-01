import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../test/axe.js";
import { QueryBoundary, type QueryLike } from "./query-boundary.js";
import { Skeleton } from "./skeleton.js";
import { StateBlock } from "./state-block.js";

function boundary(query: QueryLike<string[]>) {
  return render(
    <QueryBoundary
      query={query}
      skeleton={<Skeleton lines={3} />}
      errorTitle="We couldn't load your tasks."
      errorMessage="Check your connection and try again."
      isEmpty={(data) => data.length === 0}
      empty={<p>Nothing here</p>}
    >
      {(data) => <p>Items: {data.join(", ")}</p>}
    </QueryBoundary>,
  );
}

const base = { isPending: false, isError: false, refetch: vi.fn() };

describe("QueryBoundary and StateBlock", () => {
  it("AC1: pending shows the skeleton and a hidden Loading… status", () => {
    boundary({ ...base, data: undefined, isPending: true });
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    expect(document.querySelectorAll('[data-skeleton="line"]')).toHaveLength(3);
  });

  it("AC2: error without data shows an alert and Try again refetches once", () => {
    const refetch = vi.fn();
    boundary({ ...base, data: undefined, isError: true, refetch });
    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't load your tasks.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("AC3: empty data renders the empty node", () => {
    boundary({ ...base, data: [] });
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("AC4: data with a failed refetch still renders the data", () => {
    boundary({ ...base, data: ["a", "b"], isError: true });
    expect(screen.getByText("Items: a, b")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("AC5: no action label means no button", () => {
    render(<StateBlock kind="empty" title="No tasks yet." />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("No tasks yet.");
  });

  it.each(["empty", "error", "offline"] as const)("%s kind has no axe violations", async (kind) => {
    const { container } = render(
      <StateBlock kind={kind} title="Title" message="Message" actionLabel="Act" />,
    );
    await expectNoAxeViolations(container);
  });

  it("block skeleton renders one block", () => {
    render(<Skeleton block />);
    expect(document.querySelectorAll('[data-skeleton="block"]')).toHaveLength(1);
  });
});
