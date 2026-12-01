import type { HousingEvaluation } from "@slj/contracts";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { describe, expect, it } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { HousingResult, type HousingResultProps } from "./housing-result.js";
import source from "./housing-result.tsx?raw";

const WARNING =
  "Potential risk detected. Verify the property, landlord, lease, and payment method before sending money.";
const DISCLAIMER =
  "Calculated from your inputs only. We never invent listings or prices and do not verify properties — always confirm terms with the landlord.";

const TIGHT: HousingEvaluation = {
  currency: "USD",
  monthly: {
    totalMinor: 134000,
    lines: [
      { field: "rent", amountMinor: 110000 },
      { field: "utilities", amountMinor: 9000 },
      { field: "internet", amountMinor: 5000 },
      { field: "transportation", amountMinor: 7000 },
      { field: "laundry", amountMinor: 3000 },
      { field: "recurringFees", amountMinor: 0 },
    ],
  },
  moveIn: {
    totalMinor: 277000,
    lines: [
      { field: "rent", amountMinor: 110000 },
      { field: "deposit", amountMinor: 110000 },
      { field: "applicationFee", amountMinor: 5000 },
      { field: "connectivitySetup", amountMinor: 4000 },
      { field: "furnitureSetup", amountMinor: 30000 },
      { field: "initialGroceries", amountMinor: 12000 },
      { field: "transportationSetup", amountMinor: 6000 },
    ],
  },
  verdict: "TIGHT",
  budgetUsedPct: 107,
  overByMinor: 9000,
  flags: [],
  riskKeys: [],
  riskWarning: null,
  rough: false,
};

const FIXTURES: Record<HousingEvaluation["verdict"], HousingEvaluation> = {
  TIGHT,
  COMPATIBLE: { ...TIGHT, verdict: "COMPATIBLE", budgetUsedPct: 95, overByMinor: null },
  OVER: { ...TIGHT, verdict: "OVER", overByMinor: 30000, budgetUsedPct: 124 },
  UNKNOWN: { ...TIGHT, verdict: "UNKNOWN", budgetUsedPct: null, overByMinor: null },
};

function renderResult(overrides: Partial<HousingResultProps> = {}) {
  const props: HousingResultProps = {
    evaluation: TIGHT,
    explanation: null,
    explanationLoading: false,
    assumed: [],
    housingBudgetMinor: 125000,
    locale: "en",
    ...overrides,
  };
  const router = createMemoryRouter([{ path: "/", element: <HousingResult {...props} /> }]);
  return render(<RouterProvider router={router} />);
}

describe("HousingResult", () => {
  it("AC1: TIGHT reads the verdict and how far over the budget it is", () => {
    renderResult();
    expect(screen.getByText("Tight on your budget")).toBeInTheDocument();
    // formatMoney drops the decimals of whole amounts (see the execution log).
    expect(screen.getByText("$90 over your $1,250 housing budget")).toBeInTheDocument();
    expect(screen.getByText("$1,340")).toBeInTheDocument();
    expect(screen.getByText("$2,770")).toBeInTheDocument();
  });

  it("AC2: the risk warning from the server is an alert with exactly that text", () => {
    renderResult({
      evaluation: { ...TIGHT, riskKeys: ["NO_WRITTEN_LEASE"], riskWarning: WARNING },
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      new RegExp(`^${WARNING.replace(/[.]/g, "\\.")}$`),
    );
  });

  it("AC3: an assumed deposit carries the tag", () => {
    renderResult({ assumed: ["deposit"] });
    const deposit = screen.getByText("Deposit").closest("div");
    expect(deposit).toHaveTextContent("assumed");
    expect(screen.getAllByText("assumed")).toHaveLength(1);
  });

  it("AC4: totals show beside the explanation skeleton, then the text replaces it", () => {
    const { rerender, container } = renderResult({ explanationLoading: true });
    expect(screen.getByText("Explanation")).toBeInTheDocument();
    expect(container.querySelectorAll('[data-skeleton="line"]')).toHaveLength(2);
    expect(screen.getByText("$1,340")).toBeInTheDocument();
    const router = createMemoryRouter([
      {
        path: "/",
        element: (
          <HousingResult
            evaluation={TIGHT}
            explanation={{
              text: "Rent is most of it.",
              tips: ["Ask about utilities"],
              source: "template",
            }}
            explanationLoading={false}
            assumed={[]}
            housingBudgetMinor={125000}
            locale="en"
          />
        ),
      },
    ]);
    rerender(<RouterProvider router={router} />);
    expect(screen.getByText("Rent is most of it.")).toBeInTheDocument();
    expect(screen.getByText("Ask about utilities")).toBeInTheDocument();
    expect(container.querySelectorAll('[data-skeleton="line"]')).toHaveLength(0);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Written with AI from your numbers")).not.toBeInTheDocument();
  });

  it("AC5: UNKNOWN shows no percentage and links to Settings", () => {
    renderResult({ evaluation: FIXTURES.UNKNOWN, housingBudgetMinor: null });
    expect(screen.getByText("Add a housing budget to get a verdict")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a housing budget" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(document.body.textContent).not.toMatch(/\d+%/);
  });

  it("AC6: the source holds no copy of the risk warning", () => {
    expect(source).not.toContain("Verify the property");
    expect(source).not.toContain("Potential risk detected");
  });

  it.each(Object.keys(FIXTURES) as HousingEvaluation["verdict"][])(
    "AC7: %s has no axe violations and shows the disclaimer",
    async (verdict) => {
      const { container } = renderResult({
        evaluation: FIXTURES[verdict],
        housingBudgetMinor: verdict === "UNKNOWN" ? null : 125000,
      });
      expect(screen.getByText(DISCLAIMER)).toBeInTheDocument();
      await expectNoAxeViolations(container);
    },
  );

  it("COMPATIBLE shows the share of the budget", () => {
    renderResult({ evaluation: FIXTURES.COMPATIBLE });
    expect(screen.getByText("95% of your $1,250 housing budget")).toBeInTheDocument();
  });

  it("flags render their sentences", () => {
    renderResult({
      evaluation: { ...TIGHT, flags: ["UTILITIES_ZERO", "DEPOSIT_OVER_TWO_RENTS"] },
    });
    expect(screen.getByText("Utilities are 0 — check what is included.")).toBeInTheDocument();
    expect(screen.getByText("The deposit is more than two months' rent.")).toBeInTheDocument();
  });

  it("status region announces the result", () => {
    renderResult();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Result ready: Tight on your budget. Monthly cost $1,340.",
    );
  });

  it("zero lines show a dash, except rent", () => {
    renderResult();
    const fees = screen.getByText("Recurring fees").closest("div");
    expect(fees).toHaveTextContent("—");
  });
});
