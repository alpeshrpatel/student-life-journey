import { ApiClientError } from "@slj/api-client";
import type {
  DashboardResponse,
  HousingEvaluation,
  HousingOptionDto,
  HousingOptionListResponse,
} from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { ToastProvider, ToastViewport } from "../../ui/toast.js";
import { recommend } from "./compare-recommendation.js";
import { HousingScreen } from "./housing-screen.js";

const {
  dashboard,
  listHousingOptions,
  saveHousingOption,
  updateHousingOption,
  archiveHousingOption,
} = vi.hoisted(() => ({
  dashboard: vi.fn<() => Promise<DashboardResponse>>(),
  listHousingOptions: vi.fn<() => Promise<HousingOptionListResponse>>(),
  saveHousingOption: vi.fn<(body: unknown, opts?: unknown) => Promise<HousingOptionDto>>(),
  updateHousingOption: vi.fn<(id: string, body: unknown) => Promise<HousingOptionDto>>(),
  archiveHousingOption: vi.fn<(id: string) => Promise<void>>(),
}));
vi.mock("../../lib/api.js", () => ({
  api: {
    dashboard,
    listHousingOptions,
    saveHousingOption,
    updateHousingOption,
    archiveHousingOption,
    evaluateHousing: (body: { inputs: HousingOptionDto["inputs"]; riskKeys: string[] }) =>
      Promise.resolve({
        evaluation: evaluation(body.inputs.rent, 125000, []),
        explanation: null,
      }),
  },
}));

const INPUTS: HousingOptionDto["inputs"] = {
  currency: "USD",
  rent: 100000,
  utilities: 0,
  internet: 0,
  transportation: 0,
  laundry: 0,
  recurringFees: 0,
  deposit: 100000,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};

function evaluation(monthly: number, budget: number | null, riskKeys: string[]): HousingEvaluation {
  const verdict = budget === null ? "UNKNOWN" : monthly > budget ? "OVER" : "COMPATIBLE";
  return {
    currency: "USD",
    monthly: {
      totalMinor: monthly,
      lines: [
        { field: "rent", amountMinor: monthly },
        { field: "internet", amountMinor: 0 },
      ],
    },
    moveIn: { totalMinor: monthly * 2, lines: [{ field: "rent", amountMinor: monthly }] },
    verdict,
    budgetUsedPct: budget === null ? null : Math.round((monthly / budget) * 100),
    overByMinor: budget !== null && monthly > budget ? monthly - budget : null,
    flags: [],
    riskKeys: riskKeys as HousingEvaluation["riskKeys"],
    riskWarning: riskKeys.length > 0 ? "Potential risk detected." : null,
    rough: false,
  };
}

function option(
  id: string,
  label: string,
  monthly: number,
  extra: { risk?: string[]; day?: number; currency?: string } = {},
): HousingOptionDto {
  const ev = evaluation(monthly, 125000, extra.risk ?? []);
  const when = new Date(Date.UTC(2026, 11, extra.day ?? 1)).toISOString();
  return {
    id,
    label,
    inputs: { ...INPUTS, rent: monthly, currency: extra.currency ?? "USD" },
    riskKeys: (extra.risk ?? []) as HousingOptionDto["riskKeys"],
    inputSource: "MANUAL",
    evaluation: extra.currency === undefined ? ev : { ...ev, currency: extra.currency },
    createdAt: when,
    updatedAt: when,
  };
}

const DASHBOARD = {
  greetingName: "Alex",
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-12-20",
  arrivalTime: null,
  daysUntilArrival: 12,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  currency: "USD",
  topPriorities: [],
  journeyPhase: "PRE_ARRIVAL",
  lateArrival: false,
  openTaskCount: 0,
  doneTaskCount: 0,
  nextAction: null,
} as unknown as DashboardResponse;

const format = (minor: number) => `$${String(minor / 100)}`;

function renderScreen() {
  const router = createMemoryRouter([{ path: "/", element: <HousingScreen /> }]);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
        <ToastViewport />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

const listing = (options: HousingOptionDto[]) =>
  listHousingOptions.mockResolvedValue({ options, housingBudgetMinor: 125000 });

describe("recommend", () => {
  const a = option("a", "Elm St", 90000);
  const b = option("b", "Oak Ave", 110000, { day: 2 });

  it("picks the lowest real monthly cost among options within budget", () => {
    expect(recommend([a, b], "USD", format)).toEqual({
      key: "lowest",
      vars: { label: "Elm St", amount: "$900" },
    });
  });
  it("a tie goes to the option saved first", () => {
    const tie = option("t", "Later", 90000, { day: 3 });
    expect(recommend([tie, a], "USD", format)?.vars.label).toBe("Elm St");
  });
  it("one option without safety flags is named as the only clean one", () => {
    const risky = option("r", "Risky", 80000, { risk: ["NO_WRITTEN_LEASE"] });
    expect(recommend([risky, b], "USD", format)).toEqual({
      key: "onlyClean",
      vars: { label: "Oak Ave" },
    });
  });
  it("AC6: every option flagged names none as best", () => {
    const r1 = option("r1", "One", 80000, { risk: ["NO_WRITTEN_LEASE"] });
    const r2 = option("r2", "Two", 70000, { risk: ["PRESSURE_TO_DECIDE"], day: 2 });
    expect(recommend([r1, r2], "USD", format)).toEqual({ key: "allRisky", vars: {} });
  });
  it("all options over budget points at the closest", () => {
    const o1 = option("o1", "Pricey", 150000);
    const o2 = option("o2", "Pricier", 170000, { day: 2 });
    expect(recommend([o1, o2], "USD", format)).toEqual({
      key: "allOver",
      vars: { label: "Pricey" },
    });
  });
  it("leaves out options saved in another currency", () => {
    const eur = option("e", "Berlin", 50000, { currency: "EUR" });
    expect(recommend([eur, a], "USD", format)?.vars.label).toBe("Elm St");
  });
});

describe("HousingScreen saved options and compare", () => {
  beforeEach(() => {
    dashboard.mockReset().mockResolvedValue(DASHBOARD);
    listHousingOptions.mockReset();
    saveHousingOption.mockReset();
    updateHousingOption.mockReset();
    archiveHousingOption.mockReset();
    listing([]);
  });

  it("AC1: Save option posts once with an idempotency key, toasts and adds a switcher button", async () => {
    const u = userEvent.setup();
    const saved = option("n1", "Studio on Oak", 100000);
    saveHousingOption.mockImplementation(() => {
      listing([saved]);
      return Promise.resolve(saved);
    });
    renderScreen();
    await u.type(await screen.findByLabelText("Listing name"), "Studio on Oak");
    await u.type(screen.getByLabelText("Rent", { exact: false }), "1000");
    await u.click(screen.getByRole("button", { name: "Run the numbers" }));
    await u.click(await screen.findByRole("button", { name: "Save option" }));
    expect(saveHousingOption).toHaveBeenCalledTimes(1);
    const [body, opts] = saveHousingOption.mock.calls[0] ?? [];
    expect(body).toMatchObject({ label: "Studio on Oak", inputSource: "MANUAL" });
    expect(opts).toMatchObject({ idempotencyKey: expect.any(String) as string });
    expect(await screen.findByText("Option saved")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Studio on Oak · \$1,000/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("AC2: two options compare in a table with the lowest bold, labelled, and a recommendation", async () => {
    const u = userEvent.setup();
    listing([option("a", "Elm St", 90000), option("b", "Oak Ave", 110000, { day: 2 })]);
    renderScreen();
    await u.click(await screen.findByRole("button", { name: "Compare" }));
    const table = await screen.findByRole("table", { name: "Compare saved options" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((c) => c.textContent),
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Elm St"),
        expect.stringContaining("Oak Ave"),
      ]),
    );
    const row = within(table).getByRole("row", { name: /Real monthly cost/ });
    const cells = within(row).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("$900 (lowest)");
    expect(cells[0]).toHaveClass("font-extrabold");
    expect(cells[1]).not.toHaveTextContent("(lowest)");
    expect(
      screen.getByText("Elm St has the lowest real monthly cost at $900."),
    ).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: "Safety flags" })).toBeInTheDocument();
  });

  it("AC3: one option asks for a second", async () => {
    const u = userEvent.setup();
    listing([option("a", "Elm St", 90000)]);
    renderScreen();
    await u.click(await screen.findByRole("button", { name: "Compare" }));
    expect(await screen.findByText("Save two options to compare them.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("AC4: a 409 shows the limit message and keeps everything", async () => {
    const u = userEvent.setup();
    saveHousingOption.mockRejectedValue(new ApiClientError(409, "CONFLICT", "limit"));
    renderScreen();
    await u.type(await screen.findByLabelText("Rent", { exact: false }), "1000");
    await u.click(screen.getByRole("button", { name: "Run the numbers" }));
    await u.click(await screen.findByRole("button", { name: "Save option" }));
    expect(await screen.findAllByRole("alert")).not.toHaveLength(0);
    expect(
      screen.getByText("You have 10 saved options. Remove one to add another."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Rent", { exact: false })).toHaveValue("1000");
  });

  it("AC5: choosing a saved option fills the form and shows its evaluation", async () => {
    const u = userEvent.setup();
    listing([option("a", "Elm St", 90000)]);
    renderScreen();
    await u.click(await screen.findByRole("button", { name: /Elm St · \$900/ }));
    expect(await screen.findByLabelText("Rent", { exact: false })).toHaveValue("900");
    expect(screen.getByLabelText("Listing name")).toHaveValue("Elm St");
    expect(screen.getByRole("heading", { name: "Result" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update option" })).toBeInTheDocument();
  });

  it("Remove asks twice, then archives and returns to a blank form", async () => {
    const u = userEvent.setup();
    listing([option("a", "Elm St", 90000)]);
    archiveHousingOption.mockImplementation(() => {
      listing([]);
      return Promise.resolve();
    });
    renderScreen();
    await u.click(await screen.findByRole("button", { name: /Elm St · \$900/ }));
    await u.click(await screen.findByRole("button", { name: "Remove" }));
    expect(archiveHousingOption).not.toHaveBeenCalled();
    await u.click(screen.getByRole("button", { name: "Remove — are you sure?" }));
    expect(archiveHousingOption).toHaveBeenCalledWith("a");
    expect(await screen.findByText("Option removed")).toBeInTheDocument();
  });

  it("AC7: the compare table has no axe violations", async () => {
    const u = userEvent.setup();
    listing([option("a", "Elm St", 90000), option("b", "Oak Ave", 110000, { day: 2 })]);
    const { container } = renderScreen();
    await u.click(await screen.findByRole("button", { name: "Compare" }));
    await screen.findByRole("table");
    await expectNoAxeViolations(container);
  });
});
