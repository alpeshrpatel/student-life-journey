import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { TaskSummary, UserContext } from "../context/user-context";
import type { ToolPorts } from "./ports";
import { createCoreToolRegistry } from "./core-tools";
import type { ToolContext } from "./tool";

const task = (n: number): TaskSummary => ({
  id: `t${String(n)}`,
  title: `Task ${String(n)}`,
  reason: null,
  priority: "HIGH",
  phase: n <= 3 ? "BEFORE_ARRIVAL" : "FIRST_7_DAYS",
  category: "HOUSING",
});
const ranked = [1, 2, 3, 4, 5].map(task);

const userContext: UserContext = {
  userId: "u1",
  locale: "en",
  currency: "USD",
  relocation: {
    origin: "Chicago",
    destination: "Phoenix",
    destinationCountryCode: "US",
    destinationTimeZone: "America/Phoenix",
    arrivalDate: "2026-12-20",
    arrivalTime: null,
    monthlyBudgetMinor: 240_000,
    transportPrefs: [],
  },
  housing: {
    status: "SEARCHING",
    budgetMinor: 125_000,
    options: [
      {
        label: "Studio",
        monthlyTotalMinor: 110_000,
        moveInTotalMinor: 200_000,
        verdict: "COMPATIBLE",
        riskCount: 0,
      },
    ],
  },
  journey: { phase: "PRE_ARRIVAL", daysUntilArrival: 12, lateArrival: false },
  tasks: { top: ranked, open: ranked, doneCount: 0 },
};

const calls: string[] = [];
const ports: ToolPorts = {
  getTopPriorities: () => {
    calls.push("getTopPriorities");
    return Promise.resolve([]);
  },
  listOpenTasks: () => {
    calls.push("listOpenTasks");
    return Promise.resolve([]);
  },
  listHousingOptions: () => {
    calls.push("listHousingOptions");
    return Promise.resolve([]);
  },
  searchEssentialPlaces: (_u, category) => {
    calls.push("searchEssentialPlaces");
    return Promise.resolve(
      [1, 2, 3, 4, 5, 6].map((n) => ({
        name: `Place ${String(n)}`,
        category,
        address: "x",
        distanceMeters: n * 100,
        source: "Demo data",
        fetchedAt: null,
      })),
    );
  },
};
const ctx = (over: Partial<UserContext> = {}, p: ToolPorts = ports): ToolContext => ({
  userId: "u1",
  userContext: { ...userContext, ...over },
  ports: p,
  clock: { now: () => 0 },
});
const run = (name: string, input: unknown, c = ctx()) =>
  createCoreToolRegistry().execute({ name, input }, c);

describe("core tools (S-R1-047)", () => {
  it("AC5: exactly the seven tools are registered", () => {
    expect(
      createCoreToolRegistry()
        .list()
        .map((t) => t.name)
        .sort(),
    ).toEqual(
      [
        "estimateFromRent",
        "evaluateHousing",
        "getHousingOptions",
        "getJourneyStatus",
        "getOpenTasks",
        "getTopPriorities",
        "searchEssentialPlaces",
      ].sort(),
    );
  });

  it("AC1: top 3 of 5 ranked tasks, in order, with no port call", async () => {
    calls.length = 0;
    const r = await run("getTopPriorities", { limit: 3 });
    expect(r.ok).toBe(true);
    expect((r.output as TaskSummary[]).map((t) => t.id)).toEqual(["t1", "t2", "t3"]);
    expect(calls).toEqual([]);
  });

  it("getTopPriorities uses the port only when the context has none, and 9 is invalid", async () => {
    calls.length = 0;
    await run(
      "getTopPriorities",
      { limit: 2 },
      ctx({ tasks: { top: [], open: [], doneCount: 0 } }),
    );
    expect(calls).toEqual(["getTopPriorities"]);
    expect((await run("getTopPriorities", { limit: 9 })).error).toBe("invalid_input");
  });

  it("getJourneyStatus reads the context", async () => {
    expect((await run("getJourneyStatus", {})).output).toEqual({
      phase: "PRE_ARRIVAL",
      daysUntilArrival: 12,
      lateArrival: false,
      destination: "Phoenix",
    });
  });

  it("getOpenTasks filters by phase and caps at 20", async () => {
    const r = await run("getOpenTasks", { phase: "FIRST_7_DAYS" });
    expect((r.output as TaskSummary[]).map((t) => t.id)).toEqual(["t4", "t5"]);
    const many = Array.from({ length: 30 }, (_, i) => task(i + 10));
    const all = await run(
      "getOpenTasks",
      {},
      ctx({ tasks: { top: [], open: many, doneCount: 0 } }),
    );
    expect((all.output as unknown[]).length).toBe(20);
  });

  it("getHousingOptions returns the saved summaries", async () => {
    expect(((await run("getHousingOptions", {})).output as { label: string }[])[0]?.label).toBe(
      "Studio",
    );
  });

  it("AC2: estimateFromRent of 100000 against a 125000 budget", async () => {
    const r = await run("estimateFromRent", { rentMinor: 100_000 });
    const out = r.output as {
      monthly: { totalMinor: number };
      moveIn: { totalMinor: number };
      rough: boolean;
      assumptions: string[];
      verdict: string;
    };
    expect(out.monthly.totalMinor).toBe(110_000);
    expect(out.moveIn.totalMinor).toBe(200_000);
    expect(out.rough).toBe(true);
    expect(out.verdict).toBe("COMPATIBLE");
    expect(out.assumptions.length).toBeGreaterThanOrEqual(2);
  });

  it("evaluateHousing is deterministic and UNKNOWN without a housing budget", async () => {
    const inputs = {
      currency: "USD",
      rent: 100_000,
      utilities: 10_000,
      internet: 0,
      transportation: 0,
      laundry: 0,
      recurringFees: 0,
      deposit: 100_000,
      applicationFee: 0,
      connectivitySetup: 0,
      furnitureSetup: 0,
      initialGroceries: 0,
      transportationSetup: 0,
      riskKeys: ["PAY_BEFORE_VIEWING"],
    };
    const a = await run("evaluateHousing", inputs);
    expect(
      (a.output as { verdict: string; riskWarning: string | null }).riskWarning,
    ).not.toBeNull();
    const none = await run(
      "evaluateHousing",
      inputs,
      ctx({ housing: { status: "SEARCHING", budgetMinor: null, options: [] } }),
    );
    expect((none.output as { verdict: string }).verdict).toBe("UNKNOWN");
  });

  it("searchEssentialPlaces returns at most 4, and a port failure is ok: false", async () => {
    const ok = await run("searchEssentialPlaces", { category: "GROCERY" });
    expect((ok.output as unknown[]).length).toBe(4);
    const failing: ToolPorts = {
      ...ports,
      searchEssentialPlaces: () => Promise.reject(new Error("unavailable")),
    };
    const bad = await run("searchEssentialPlaces", { category: "GROCERY" }, ctx({}, failing));
    expect(bad.ok).toBe(false);
  });

  it("AC4: the source has no LLM call and no write", () => {
    const source = readFileSync(new URL("./core-tools.ts", import.meta.url), "utf8")
      // The comment block states the rule in words; only code is scanned.
      .replace(/\/\*[\s\S]*?\*\//, "");
    for (const banned of [
      "generateText",
      "streamText",
      "generateStructured",
      "insert",
      "update",
      "delete",
    ]) {
      expect(source).not.toContain(banned);
    }
  });
});
