import {
  evaluateHousing,
  HousingInputsSchema,
  PlanPhaseSchema,
  RiskKeySchema,
  type HousingEvaluation,
  type HousingInputs,
  type JourneyPhase,
} from "@slj/domain";
import { z } from "zod";
import {
  HousingOptionSummarySchema,
  TaskSummarySchema,
  type HousingOptionSummary,
  type TaskSummary,
} from "../context/user-context";
import type { Tool } from "./tool";
import { PlaceSummarySchema, type PlaceSummary } from "./ports";
import { ToolRegistry } from "./tool-registry";

/*
 * The only source of facts for the R1 agents (05 §6). Every tool is read-only: it reads the already
 * loaded UserContext, or one port. A rule test keeps LLM calls and writes out of this file.
 */

const MAX_OPEN = 20;
const MAX_PLACES = 4;

const evaluation = z.custom<HousingEvaluation>(
  (v) => typeof v === "object" && v !== null && "verdict" in v && "monthly" in v,
);

interface JourneyStatus {
  phase: JourneyPhase;
  daysUntilArrival: number;
  lateArrival: boolean;
  destination: string;
}

const journeyStatus: Tool<Record<string, never>, JourneyStatus> = {
  name: "getJourneyStatus",
  description: "Where the mover is in the journey: phase, days until arrival and destination.",
  input: z.object({}).strict(),
  output: z.object({
    phase: z.string(),
    daysUntilArrival: z.number().int(),
    lateArrival: z.boolean(),
    destination: z.string(),
  }) as unknown as z.ZodType<JourneyStatus>,
  execute: (_input, { userContext: c }) =>
    Promise.resolve({
      phase: c.journey.phase,
      daysUntilArrival: c.journey.daysUntilArrival,
      lateArrival: c.journey.lateArrival,
      destination: c.relocation.destination,
    }),
};

const topPriorities: Tool<{ limit: number }, TaskSummary[]> = {
  name: "getTopPriorities",
  description: "The mover's highest-ranked open tasks, already ordered.",
  input: z.object({ limit: z.number().int().min(1).max(5) }),
  output: z.array(TaskSummarySchema),
  execute: async ({ limit }, { userContext, ports, userId }) => {
    const top = userContext.tasks.top;
    // The context already ranks them; a port is the fallback only when nothing was loaded.
    return top.length > 0 ? top.slice(0, limit) : ports.getTopPriorities(userId, limit);
  },
};

const openTasks: Tool<{ phase?: z.infer<typeof PlanPhaseSchema> | undefined }, TaskSummary[]> = {
  name: "getOpenTasks",
  description: "Open tasks, optionally for one plan phase (at most 20).",
  input: z.object({ phase: PlanPhaseSchema.optional() }),
  output: z.array(TaskSummarySchema).max(MAX_OPEN),
  execute: ({ phase }, { userContext }) =>
    Promise.resolve(
      userContext.tasks.open
        .filter((t) => phase === undefined || t.phase === phase)
        .slice(0, MAX_OPEN),
    ),
};

const housingOptions: Tool<Record<string, never>, HousingOptionSummary[]> = {
  name: "getHousingOptions",
  description: "The housing options the mover has saved, with their verdicts.",
  input: z.object({}).strict(),
  output: z.array(HousingOptionSummarySchema),
  execute: (_input, { userContext }) => Promise.resolve(userContext.housing.options),
};

const HousingEvaluateInput = HousingInputsSchema.extend({
  riskKeys: z.array(RiskKeySchema).max(5).optional(),
});

const evaluateHousingTool: Tool<
  HousingInputs & { riskKeys?: z.infer<typeof RiskKeySchema>[] | undefined },
  HousingEvaluation
> = {
  name: "evaluateHousing",
  description: "Deterministic monthly and move-in cost, verdict and risk warning for one listing.",
  input: HousingEvaluateInput,
  output: evaluation,
  execute: ({ riskKeys, ...inputs }, { userContext }) =>
    Promise.resolve(
      evaluateHousing({
        inputs,
        housingBudgetMinor: userContext.housing.budgetMinor,
        monthlyBudgetMinor: userContext.relocation.monthlyBudgetMinor,
        riskKeys: riskKeys ?? [],
      }),
    ),
};

/** A rough estimate from rent alone: every default is listed in `assumptions`. */
const estimateFromRent: Tool<{ rentMinor: number }, HousingEvaluation & { assumptions: string[] }> =
  {
    name: "estimateFromRent",
    description:
      "A rough monthly and move-in estimate from the rent alone, with the assumptions listed.",
    input: z.object({ rentMinor: z.number().int().positive() }),
    output: z.custom<HousingEvaluation & { assumptions: string[] }>(
      (v) => typeof v === "object" && v !== null && "assumptions" in v && "verdict" in v,
    ),
    execute: ({ rentMinor }, { userContext }) =>
      Promise.resolve({
        ...evaluateHousing({
          inputs: {
            currency: userContext.currency,
            rent: rentMinor,
            utilities: Math.round(rentMinor / 10),
            internet: 0,
            transportation: 0,
            laundry: 0,
            recurringFees: 0,
            deposit: rentMinor,
            applicationFee: 0,
            connectivitySetup: 0,
            furnitureSetup: 0,
            initialGroceries: 0,
            transportationSetup: 0,
          },
          housingBudgetMinor: userContext.housing.budgetMinor,
          monthlyBudgetMinor: userContext.relocation.monthlyBudgetMinor,
          riskKeys: [],
          rough: true,
        }),
        assumptions: [
          "assumed: utilities 10% of rent",
          "assumed: deposit is one month of rent",
          "assumed: internet, transportation, laundry, fees and setup costs are 0",
        ],
      }),
  };

const searchEssentialPlaces: Tool<
  { category: "GROCERY" | "PHARMACY" | "HEALTHCARE" | "TRANSIT" | "LAUNDRY" },
  PlaceSummary[]
> = {
  name: "searchEssentialPlaces",
  description:
    "Nearby essentials (grocery, pharmacy, healthcare, transit, laundry), nearest first.",
  input: z.object({
    category: z.enum(["GROCERY", "PHARMACY", "HEALTHCARE", "TRANSIT", "LAUNDRY"]),
  }),
  output: z.array(PlaceSummarySchema).max(MAX_PLACES),
  execute: async ({ category }, { ports, userId }) =>
    (await ports.searchEssentialPlaces(userId, category)).slice(0, MAX_PLACES),
};

export function createCoreToolRegistry(): ToolRegistry {
  const registry = new ToolRegistry();
  registry.register(journeyStatus);
  registry.register(topPriorities);
  registry.register(openTasks);
  registry.register(housingOptions);
  registry.register(evaluateHousingTool);
  registry.register(estimateFromRent);
  registry.register(searchEssentialPlaces);
  return registry;
}
