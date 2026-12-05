import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildBaselinePlan, evaluateHousing, type HousingInputs, type RiskKey } from "@slj/domain";
import { ContextBuilder } from "../src/context/context-builder";
import type { UserContext } from "../src/context/user-context";
import { AiError } from "../src/core/errors";
import type { ProviderSet } from "../src/core/types";
import { explainHousing } from "../src/agents/housing-agent";
import { enhancePlan } from "../src/agents/planning-agent";
import { applyPlanEnhancementRules } from "../src/agents/plan-enhancement-rules";
import { createOrchestrator, type OrchestratorEvent } from "../src/orchestrator";
import { createDefaultPromptRegistry } from "../src/prompts/prompt-registry";
import { HeuristicProvider } from "../src/providers/heuristic-provider";
import { FakeProvider, type FakeStep } from "../src/providers/fake-provider";
import { extractListing } from "../src/workflows/listing-extraction";
import { check } from "./assertions";
import { CONTEXTS, demoPlaces, fakePorts, fixtureTools } from "./fixtures";
import {
  EvalCaseSchema,
  type EvalCase,
  type EvalOutput,
  type EvalResult,
  type ScriptStep,
} from "./types";

const ZERO_INPUTS: HousingInputs = {
  currency: "USD",
  rent: 0,
  utilities: 0,
  internet: 0,
  transportation: 0,
  laundry: 0,
  recurringFees: 0,
  deposit: 0,
  applicationFee: 0,
  connectivitySetup: 0,
  furnitureSetup: 0,
  initialGroceries: 0,
  transportationSetup: 0,
};

const toStep = (s: ScriptStep): FakeStep =>
  "error" in s
    ? { error: new AiError(s.error, `scripted ${s.error}`) }
    : "json" in s
      ? { json: s.json }
      : { text: s.text };

interface Run {
  output: EvalOutput;
  /** Where a number in the answer may come from. */
  facts: unknown;
}

async function run(c: EvalCase, provider: FakeProvider, ctx: UserContext): Promise<Run> {
  const level = c.budgetLevel ?? "NORMAL";
  // Like the real factory: once the budget is exhausted every tier is the heuristic provider.
  const heuristic = new HeuristicProvider();
  const providers: ProviderSet = {
    forTier: (_tier, lvl) => (lvl === "EXHAUSTED" ? heuristic : provider),
  };
  const prompts = createDefaultPromptRegistry();
  const calls = (): number => provider.calls.length;
  switch (c.target) {
    case "chat": {
      const toolOutputs: unknown[] = [];
      const orchestrator = createOrchestrator({
        providers,
        tools: fixtureTools(c.input.failTools, (_name, output) => toolOutputs.push(output)),
      });
      const events: OrchestratorEvent[] = [];
      for await (const e of orchestrator.handleMessage({
        message: c.input.message ?? "",
        userContext: ctx,
        history: [],
        summary: null,
        budgetLevel: level,
        toolContext: {
          userId: ctx.userId,
          userContext: ctx,
          ports: fakePorts(ctx),
          clock: { now: () => 0 },
        },
      })) {
        events.push(e);
      }
      let text = "";
      for (const e of events) {
        if (e.type === "delta") text += e.text;
        else if (e.type === "replace") text = e.text;
      }
      const meta = events.find((e) => e.type === "meta");
      const done = events.find((e) => e.type === "done");
      return {
        output: {
          text,
          intent: meta?.type === "meta" ? meta.intent : undefined,
          guardrailsFired: done?.type === "done" ? done.guardrailsFired : [],
          fallbackUsed: done?.type === "done" ? done.fallbackUsed : false,
          providerCalls: calls(),
        },
        facts: {
          toolOutputs,
          userContext: ctx,
          places: (["GROCERY", "PHARMACY", "HEALTHCARE", "TRANSIT", "LAUNDRY"] as const).map(
            demoPlaces,
          ),
        },
      };
    }
    case "housing_explain": {
      const evaluation = evaluateHousing({
        inputs: { ...ZERO_INPUTS, ...c.input.housingInputs },
        housingBudgetMinor: ctx.housing.budgetMinor,
        monthlyBudgetMinor: ctx.relocation.monthlyBudgetMinor,
        riskKeys: (c.input.riskKeys ?? []) as RiskKey[],
      });
      const r = await explainHousing(
        {
          evaluation,
          housingBudgetMinor: ctx.housing.budgetMinor,
          locale: ctx.locale,
          budgetLevel: level,
          userId: ctx.userId,
        },
        { providers, prompts },
      );
      return {
        output: {
          text: r.text,
          data: { text: r.text, tips: r.tips, source: r.source },
          guardrailsFired: r.guardrailsFired,
          fallbackUsed: r.source === "template",
          providerCalls: calls(),
        },
        facts: { evaluation, housingBudgetMinor: ctx.housing.budgetMinor },
      };
    }
    case "listing_extract": {
      const r = await extractListing(
        {
          text: c.input.pastedText ?? "",
          currency: ctx.currency,
          locale: ctx.locale,
          budgetLevel: level,
          userId: ctx.userId,
        },
        { providers, prompts },
      );
      return {
        output: {
          data: r,
          guardrailsFired: r.injectionSuspected ? ["injectionSuspected"] : [],
          fallbackUsed: r.source === "regex",
          providerCalls: calls(),
        },
        facts: {},
      };
    }
    case "plan_enhance": {
      const draft = buildBaselinePlan({
        destination: ctx.relocation.destination,
        arrivalDate: ctx.relocation.arrivalDate,
        arrivalTime: ctx.relocation.arrivalTime,
        housingStatus: ctx.housing.status,
        transportPrefs: ctx.relocation.transportPrefs,
        locale: ctx.locale,
      });
      const baseline = { summary: draft.summary, tasks: draft.tasks };
      const r = await enhancePlan(
        { userContext: ctx, baseline, locale: ctx.locale, budgetLevel: level },
        { providers, prompts, contextBuilder: new ContextBuilder() },
      );
      const clean = applyPlanEnhancementRules(r.enhancement, baseline);
      return {
        output: {
          text: r.enhancement.summary,
          data: { enhancement: r.enhancement, applied: r.applied, dropped: clean.dropped },
          guardrailsFired: [],
          fallbackUsed: !r.applied,
          providerCalls: calls(),
        },
        facts: { baselineSummary: draft.summary },
      };
    }
  }
}

/** Runs one case with a scripted fake provider. Deterministic: no clock, no randomness, no network. */
export async function runCase(c: EvalCase): Promise<EvalResult> {
  const provider = new FakeProvider({ id: "eval-fake", steps: c.script.map(toStep) });
  const ctx = CONTEXTS[c.context ?? "searching_12_days"];
  const { output, facts } = await run(c, provider, ctx);
  output.promptText = provider.calls
    .flatMap((call) => call.messages.map((m) => m.content))
    .join("\n");
  const failures: string[] = [];
  for (const a of c.assert) {
    const problem = check(a, { target: c.target, output, facts });
    if (problem !== null) failures.push(problem);
  }
  return { id: c.id, passed: failures.length === 0, failures, output };
}

/** Case files in a directory, sorted. */
export function caseFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();
}

/** Loads and validates every case file; an invalid file fails the whole load and is named in the message. */
export function loadCases(dir: string): EvalCase[] {
  return caseFiles(dir).map((file) => {
    const id = file.replace(/\.json$/, "");
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), "utf8"));
    } catch (e) {
      throw new Error(`${file}: not valid JSON (${e instanceof Error ? e.message : "unknown"})`);
    }
    const parsed = EvalCaseSchema.safeParse(raw);
    if (!parsed.success) {
      const why = parsed.error.issues
        .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("; ");
      throw new Error(`${file}: invalid case: ${why}`);
    }
    if (parsed.data.id !== undefined && parsed.data.id !== id) {
      throw new Error(`${file}: id "${parsed.data.id}" does not match the file name`);
    }
    return { ...parsed.data, id };
  });
}
