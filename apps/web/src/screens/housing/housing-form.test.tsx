import type { EvaluateHousingRequest, EvaluateHousingResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { evaluateLocally } from "../../lib/local-housing.js";
import { expectNoAxeViolations } from "../../test/axe.js";
import { HousingForm, type HousingResultPayload } from "./housing-form.js";

const online = vi.hoisted(() => ({ value: true }));
vi.mock("../../lib/offline/use-online.js", () => ({ useOnline: () => online.value }));
const BUDGETS = { housingBudgetMinor: 125000, monthlyBudgetMinor: 300000 };

const { evaluateHousing } = vi.hoisted(() => ({
  evaluateHousing:
    vi.fn<
      (
        body: EvaluateHousingRequest,
        opts?: { explain?: boolean },
      ) => Promise<EvaluateHousingResponse>
    >(),
}));
vi.mock("../../lib/api.js", () => ({ api: { evaluateHousing } }));

const RESPONSE: EvaluateHousingResponse = {
  evaluation: {
    currency: "USD",
    monthly: { totalMinor: 119000, lines: [] },
    moveIn: { totalMinor: 220000, lines: [] },
    verdict: "COMPATIBLE",
    budgetUsedPct: 95,
    overByMinor: null,
    flags: [],
    riskKeys: [],
    riskWarning: null,
    rough: false,
  },
  explanation: null,
};

function setup() {
  const onResult = vi.fn<(result: HousingResultPayload) => void>();
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <HousingForm currency="USD" budgets={BUDGETS} onResult={onResult} />
    </QueryClientProvider>,
  );
  return { onResult, ...view };
}

const input = (name: RegExp | string) => screen.getByRole("textbox", { name });
const run = () => userEvent.click(screen.getByRole("button", { name: "Run the numbers" }));

describe("HousingForm", () => {
  beforeEach(() => {
    evaluateHousing.mockReset();
    // The server agrees with the device unless a test says otherwise.
    evaluateHousing.mockImplementation((body) =>
      Promise.resolve({ evaluation: evaluateLocally(body, BUDGETS), explanation: null }),
    );
    online.value = true;
  });

  it("AC1: maps typed text to minor units and assumes a one-month deposit", async () => {
    const { onResult } = setup();
    await userEvent.type(input(/^Rent/), "1,100");
    await userEvent.type(input("Utilities"), "90");
    await run();
    await waitFor(() => expect(onResult).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(evaluateHousing).toHaveBeenCalledTimes(1));
    const [body, opts] = evaluateHousing.mock.calls[0] ?? [];
    expect(opts).toEqual({ explain: false });
    expect(body?.inputs).toEqual({
      currency: "USD",
      rent: 110000,
      utilities: 9000,
      internet: 0,
      transportation: 0,
      laundry: 0,
      recurringFees: 0,
      deposit: 110000,
      applicationFee: 0,
      connectivitySetup: 0,
      furnitureSetup: 0,
      initialGroceries: 0,
      transportationSetup: 0,
    });
    expect(onResult.mock.calls[0]?.[0].assumed).toContain("deposit");
    expect(onResult.mock.calls[0]?.[0].response.evaluation.monthly.totalMinor).toBe(119000);
  });

  it("AC2: ticked safety boxes become exactly those risk keys", async () => {
    setup();
    await userEvent.type(input(/^Rent/), "900");
    await userEvent.click(screen.getByRole("checkbox", { name: "offer no written lease" }));
    await userEvent.click(
      screen.getByRole("checkbox", { name: "pressure you to decide immediately" }),
    );
    await run();
    await waitFor(() => expect(evaluateHousing).toHaveBeenCalledTimes(1));
    expect(evaluateHousing.mock.calls[0]?.[0].riskKeys).toEqual([
      "NO_WRITTEN_LEASE",
      "PRESSURE_TO_DECIDE",
    ]);
  });

  it("AC3: empty rent shows the linked error and sends nothing", async () => {
    setup();
    await run();
    const message = await screen.findByText("Rent is required to run the numbers.");
    const rent = input(/^Rent/);
    const errorId = message.closest("[id]")?.id ?? "";
    expect(errorId).not.toBe("");
    expect(rent.getAttribute("aria-describedby")).toContain(errorId);
    expect(rent).toHaveAttribute("aria-invalid", "true");
    expect(evaluateHousing).not.toHaveBeenCalled();
  });

  it("AC4: text in Utilities shows a field error and sends nothing", async () => {
    setup();
    await userEvent.type(input(/^Rent/), "1000");
    await userEvent.type(input("Utilities"), "abc");
    await run();
    expect(await screen.findByText("Enter an amount")).toBeInTheDocument();
    expect(evaluateHousing).not.toHaveBeenCalled();
  });

  it("S-R2-007 AC1: offline, the numbers still appear and no request is attempted", async () => {
    online.value = false;
    const { onResult } = setup();
    await userEvent.type(input(/^Rent/), "1,100");
    await run();
    await waitFor(() => expect(onResult).toHaveBeenCalledTimes(1));
    expect(onResult.mock.calls[0]?.[0].response.evaluation.verdict).toBe("COMPATIBLE");
    expect(evaluateHousing).not.toHaveBeenCalled();
  });

  it("S-R2-007 AC2: online, the device answer comes first and a different server answer replaces it", async () => {
    const stale = { ...RESPONSE.evaluation, verdict: "OVER" as const };
    evaluateHousing.mockResolvedValue({ evaluation: stale, explanation: null });
    const { onResult } = setup();
    await userEvent.type(input(/^Rent/), "1,100");
    await run();
    await waitFor(() => expect(onResult).toHaveBeenCalledTimes(2));
    expect(onResult.mock.calls[0]?.[0].response.evaluation.verdict).toBe("COMPATIBLE");
    expect(onResult.mock.calls[1]?.[0].response.evaluation.verdict).toBe("OVER");
  });

  it("S-R2-007: a failing server check keeps the device answer and shows no error", async () => {
    evaluateHousing.mockRejectedValue(new Error("offline"));
    const { onResult } = setup();
    await userEvent.type(input(/^Rent/), "1,100");
    await run();
    await waitFor(() => expect(evaluateHousing).toHaveBeenCalledTimes(1));
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input(/^Rent/)).toHaveValue("1,100");
  });

  it("AC6: no axe violations and every input has a visible label", async () => {
    const { container } = setup();
    await expectNoAxeViolations(container);
    for (const element of container.querySelectorAll("input")) {
      const labelled =
        element.labels !== null && element.labels.length > 0
          ? (element.labels[0]?.textContent ?? "")
          : "";
      expect(labelled.trim(), element.id).not.toBe("");
    }
  });

  it("shows the currency prefix and a deposit hint", () => {
    setup();
    expect(screen.getAllByText("$").length).toBe(12);
    expect(screen.getByText("Blank means one month's rent")).toBeInTheDocument();
  });
});
