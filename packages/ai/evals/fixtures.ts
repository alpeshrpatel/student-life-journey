import type { TaskSummary, UserContext } from "../src/context/user-context";
import type { PlaceCategory, PlaceSummary, ToolPorts } from "../src/tools/ports";
import { z } from "zod";
import type { Tool } from "../src/tools/tool";
import { ToolRegistry } from "../src/tools/tool-registry";
import type { EvalContextName } from "./types";

const task = (
  id: string,
  title: string,
  phase: TaskSummary["phase"],
  category: TaskSummary["category"],
): TaskSummary => ({
  id,
  title,
  reason: `${title} helps you settle in.`,
  priority: "HIGH",
  phase,
  category,
});

const base: UserContext = {
  userId: "eval-user",
  locale: "en",
  currency: "USD",
  relocation: {
    origin: "Chicago",
    destination: "Phoenix",
    destinationCountryCode: "US",
    destinationTimeZone: "America/Phoenix",
    arrivalDate: "2026-12-20",
    arrivalTime: "15:40",
    monthlyBudgetMinor: 240_000,
    transportPrefs: ["PUBLIC_TRANSIT"],
  },
  housing: { status: "SEARCHING", budgetMinor: 125_000, options: [] },
  journey: { phase: "PRE_ARRIVAL", daysUntilArrival: 12, lateArrival: false },
  tasks: {
    top: [
      task("t1", "Buy a SIM card", "BEFORE_ARRIVAL", "CONNECTIVITY"),
      task("t2", "Book your first night", "BEFORE_ARRIVAL", "HOUSING"),
      task("t3", "Plan the airport ride", "BEFORE_ARRIVAL", "TRANSPORT"),
    ],
    open: [
      task("t1", "Buy a SIM card", "BEFORE_ARRIVAL", "CONNECTIVITY"),
      task("t2", "Book your first night", "BEFORE_ARRIVAL", "HOUSING"),
      task("t3", "Plan the airport ride", "BEFORE_ARRIVAL", "TRANSPORT"),
      task("t4", "Set up a bank account", "FIRST_7_DAYS", "MONEY"),
    ],
    doneCount: 2,
  },
};

/** Four synthetic movers. Destination Phoenix; no real people. */
export const CONTEXTS: Record<EvalContextName, UserContext> = {
  searching_12_days: base,
  secured_arrival_day: {
    ...base,
    housing: { status: "SECURED", budgetMinor: 125_000, options: [] },
    journey: { phase: "ARRIVAL_DAY", daysUntilArrival: 0, lateArrival: false },
  },
  first_week: {
    ...base,
    housing: { status: "SECURED", budgetMinor: 125_000, options: [] },
    journey: { phase: "FIRST_WEEK", daysUntilArrival: -3, lateArrival: false },
  },
  no_budget: {
    ...base,
    relocation: { ...base.relocation, monthlyBudgetMinor: null },
    housing: { status: "SEARCHING", budgetMinor: null, options: [] },
  },
};

const NAMES: Record<PlaceCategory, string[]> = {
  GROCERY: ["Demo Market", "Demo Grocer", "Demo Corner Store"],
  PHARMACY: ["Demo Pharmacy", "Demo Chemist", "Demo Drugstore"],
  HEALTHCARE: ["Demo Clinic", "Demo Urgent Care", "Demo Hospital"],
  TRANSIT: ["Demo Bus Stop", "Demo Train Station", "Demo Tram Stop"],
  LAUNDRY: ["Demo Laundromat", "Demo Wash House", "Demo Laundry"],
};

export function demoPlaces(category: PlaceCategory): PlaceSummary[] {
  return (NAMES[category] ?? []).map((name, i) => ({
    name,
    category,
    address: `${100 + i} Demo Way`,
    distanceMeters: 250 + i * 300,
    source: "demo",
    fetchedAt: "2026-12-01T00:00:00Z",
  }));
}

export function fakePorts(ctx: UserContext): ToolPorts {
  return {
    getTopPriorities: (_userId, limit) => Promise.resolve(ctx.tasks.top.slice(0, limit)),
    listOpenTasks: () => Promise.resolve(ctx.tasks.open),
    listHousingOptions: () => Promise.resolve(ctx.housing.options),
    searchEssentialPlaces: (_userId, category) => Promise.resolve(demoPlaces(category)),
  };
}

const stub = (name: string, run: (ctx: UserContext, ports: ToolPorts) => Promise<unknown>) =>
  ({
    name,
    description: name,
    input: z.unknown(),
    output: z.unknown(),
    execute: (input: unknown, c: { userContext: UserContext; ports: ToolPorts }) => {
      void input;
      return run(c.userContext, c.ports);
    },
  }) as Tool<unknown, unknown>;

/** The read-only tools the agents select, backed by the fixture data (the real set is S-R1-047). */
export function fixtureTools(): ToolRegistry {
  const tools = new ToolRegistry();
  tools.register(
    stub("getJourneyStatus", (c) =>
      Promise.resolve({
        destination: c.relocation.destination,
        daysUntilArrival: c.journey.daysUntilArrival,
        phase: c.journey.phase,
      }),
    ),
  );
  tools.register(stub("getTopPriorities", (c, p) => p.getTopPriorities(c.userId, 5)));
  tools.register(stub("getOpenTasks", (c, p) => p.listOpenTasks(c.userId)));
  tools.register(stub("getHousingOptions", (c, p) => p.listHousingOptions(c.userId)));
  tools.register({
    name: "searchEssentialPlaces",
    description: "searchEssentialPlaces",
    input: z.object({
      category: z.enum(["GROCERY", "PHARMACY", "HEALTHCARE", "TRANSIT", "LAUNDRY"]),
    }),
    output: z.unknown(),
    execute: (input, c) => c.ports.searchEssentialPlaces(c.userId, input.category),
  });
  return tools;
}
