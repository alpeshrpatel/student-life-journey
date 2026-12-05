import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { PastPlans } from "./past-plans.js";

const { listPastPlans } = vi.hoisted(() => ({ listPastPlans: vi.fn() }));
vi.mock("../../lib/api.js", () => ({ api: { listPastPlans } }));

function view() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PastPlans />
    </QueryClientProvider>,
  );
}

describe("PastPlans", () => {
  it("says so when there are none", async () => {
    listPastPlans.mockResolvedValue({ plans: [] });
    view();
    expect(await screen.findByText("No past plans yet.")).toBeInTheDocument();
  });

  it("lists a kept plan with its progress and tasks", async () => {
    listPastPlans.mockResolvedValue({
      plans: [
        {
          id: "p1",
          destination: "Phoenix",
          arrivalDate: "2026-11-16",
          summary: "s",
          archivedAt: "2026-12-05T10:00:00.000Z",
          tasks: [
            {
              title: "Reach your accommodation",
              phase: "FIRST_24_HOURS",
              status: "DONE",
              dueDate: null,
            },
            {
              title: "Connect to the internet",
              phase: "FIRST_24_HOURS",
              status: "OPEN",
              dueDate: null,
            },
          ],
        },
      ],
    });
    const { container } = view();
    expect(await screen.findByText(/Phoenix, arriving/)).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 tasks done/)).toBeInTheDocument();
    expect(screen.getByText("Reach your accommodation")).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});
