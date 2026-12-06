import type { DashboardReadiness } from "@slj/contracts";
import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { MyLifeGrid } from "./my-life-grid.js";
import { ReadinessBlock } from "./readiness-block.js";

const CATEGORIES = [
  "TRAVEL",
  "HOUSING",
  "CONNECTIVITY",
  "FOOD",
  "TRANSPORT",
  "MONEY",
  "SAFETY",
  "HEALTH",
  "DAILY_LIVING",
] as const;

const READINESS: DashboardReadiness = {
  score: 34,
  stage: "SURVIVE",
  categories: CATEGORIES.map((category, index) => ({
    category,
    percent: index === 0 ? 50 : index === 8 ? null : 0,
    done: index === 0 ? 1 : 0,
    total: index === 0 ? 2 : index === 8 ? 0 : 3,
  })),
};

function renderBoth(readiness = READINESS) {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        element: (
          <>
            <ReadinessBlock readiness={readiness} />
            <MyLifeGrid readiness={readiness} />
          </>
        ),
      },
      { path: "/tasks", element: <p>tasks</p> },
    ],
    { initialEntries: ["/"] },
  );
  return render(<RouterProvider router={router} />);
}

describe("ReadinessBlock and MyLifeGrid (S-R2-011)", () => {
  it("AC1: shows the score, the stage word and a progressbar with the value", () => {
    renderBoth();
    const block = screen.getByRole("region", { name: "Life readiness" });
    expect(within(block).getByText("34")).toBeInTheDocument();
    expect(within(block).getByText("Survive")).toBeInTheDocument();
    expect(within(block).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "34");
    expect(within(block).getByText(/planning aid, not a grade/)).toBeInTheDocument();
  });

  it("AC2: nine cells in the fixed order, each a link to the filtered tasks screen", () => {
    renderBoth();
    const grid = screen.getByRole("region", { name: "My life" });
    const links = within(grid).getAllByRole("link");
    expect(links).toHaveLength(9);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      CATEGORIES.map((c) => `/tasks?category=${c}`),
    );
    expect(links[0]).toHaveAccessibleName("Travel: 1 of 2 tasks done");
    expect(links[1]).toHaveAccessibleName("Housing: 0 of 3 tasks done");
  });

  it("a category with no tasks says so instead of 0 of 0", () => {
    renderBoth();
    const grid = screen.getByRole("region", { name: "My life" });
    expect(within(grid).getByText("No tasks yet")).toBeInTheDocument();
    expect(
      within(grid).getByRole("link", { name: "Daily living: no tasks yet" }),
    ).toBeInTheDocument();
  });

  it("score 100 reads Thrive", () => {
    renderBoth({ ...READINESS, score: 100, stage: "THRIVE" });
    expect(screen.getByText("Thrive")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")[0]).toHaveAttribute("aria-valuenow", "100");
  });

  it("AC5: no urgent colour and no colour keyed to the score in either component", async () => {
    const sources = await Promise.all([
      import("./readiness-block.tsx?raw"),
      import("./my-life-grid.tsx?raw"),
    ]);
    for (const source of sources) {
      expect(source.default).not.toMatch(/urgent/);
      expect(source.default).not.toMatch(/score\s*[<>]/);
    }
  });

  it("AC6: no axe violations", async () => {
    const { container } = renderBoth();
    await expectNoAxeViolations(container);
  });
});
