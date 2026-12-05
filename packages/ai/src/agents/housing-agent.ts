import { toMinor, type HousingEvaluation, type Verdict } from "@slj/domain";
import { buildDigest } from "../context/context-builder";
import type { HousingOptionSummary } from "../context/user-context";
import { AiError } from "../core/errors";
import type { ModelTier } from "../core/provider";
import type { BudgetLevel, Facts, ProviderSet, RenderedPrompt } from "../core/types";
import { createOutputChain } from "../guardrails/output-guardrails";
import { extractNumbers } from "../guardrails/patterns";
import { ConciergeReplyPrompt } from "../prompts/concierge-reply";
import { HousingExplainPrompt } from "../prompts/housing-explain";
import type { PromptRegistry } from "../prompts/prompt-registry";
import { render } from "../prompts/types";
import { amountFormatter, explainEvaluation } from "../providers/heuristic/housing-explanation";
import type { Intent } from "../schemas/intent";
import { HousingExplanationSchema } from "../schemas/housing-explanation";
import type { ToolCall } from "../tools/tool";
import { BaseAgent, type AgentInput } from "./base-agent";

const VERDICT_WORDS: Record<Verdict, string> = {
  COMPATIBLE: "within your housing budget",
  TIGHT: "slightly over your housing budget",
  OVER: "over your housing budget",
  UNKNOWN: "no housing budget set",
};

const isArray = (v: unknown): v is unknown[] => Array.isArray(v);

export class HousingAgent extends BaseAgent {
  readonly name = "housing" as const;
  readonly intents: readonly Intent[] = ["AFFORDABILITY"];

  protected tier(): ModelTier {
    return "CHEAP";
  }

  protected selectTools(input: AgentInput): ToolCall[] {
    const calls: ToolCall[] = [{ name: "getHousingOptions", input: {} }];
    const amounts = extractNumbers(input.message);
    const only = amounts.length === 1 ? Number(amounts[0]) : NaN;
    if (Number.isFinite(only) && only > 0 && input.userContext.housing.options.length === 0) {
      calls.push({
        name: "estimateFromRent",
        input: { rentMinor: toMinor(only, input.userContext.currency) },
      });
    }
    return calls;
  }

  protected buildPrompt(input: AgentInput, facts: Facts): RenderedPrompt {
    return render(
      ConciergeReplyPrompt,
      {
        agentName: this.name,
        digest: buildDigest(input.userContext),
        facts,
        summary: input.summary,
        message: input.message,
        locale: input.locale,
      },
      input.history,
    );
  }

  protected fallback(input: AgentInput, facts: Facts): string {
    const fmt = amountFormatter(input.locale);
    const currency = input.userContext.currency;
    const options = isArray(facts.getHousingOptions)
      ? (facts.getHousingOptions as HousingOptionSummary[])
      : [];
    if (options.length > 0) {
      const lines = options
        .slice(0, 3)
        .map(
          (o) =>
            `${o.label}: ${fmt(o.monthlyTotalMinor, currency)} a month, ${VERDICT_WORDS[o.verdict]}.`,
        );
      return `${lines.join("\n")}\nOpen Housing to compare them.`;
    }
    const rough = facts.estimateFromRent as
      (HousingEvaluation & { assumptions?: string[] }) | undefined;
    if (rough && typeof rough === "object" && "monthly" in rough) {
      const rent = rough.monthly.lines.find((l) => l.field === "rent")?.amountMinor ?? 0;
      const assumptions = (rough.assumptions ?? [])
        .map((a) => a.replace(/^assumed:\s*/i, ""))
        .join("; ");
      return `Rough estimate for rent of ${fmt(rent, currency)}: about ${fmt(rough.monthly.totalMinor, currency)} a month and ${fmt(rough.moveIn.totalMinor, currency)} to move in${assumptions ? `, assuming ${assumptions}` : ""}. Enter the real costs in Housing for an exact answer.`;
    }
    return "Add a place in Housing with its rent and fees and I'll tell you if it fits your budget.";
  }
}

export interface ExplainInput {
  evaluation: HousingEvaluation;
  housingBudgetMinor: number | null;
  locale: string;
  budgetLevel: BudgetLevel;
  userId?: string;
}
export interface ExplainResult {
  text: string;
  tips: string[];
  source: "template" | "ai";
  providerId: string;
  guardrailsFired: string[];
}

const RISK_TIP = "Verify the landlord and lease before any payment.";

function template(input: ExplainInput): ExplainResult {
  const { explanation, tips } = explainEvaluation(
    input.evaluation,
    input.housingBudgetMinor,
    amountFormatter(input.locale),
  );
  const all = input.evaluation.riskKeys.length > 0 && tips.length < 4 ? [...tips, RISK_TIP] : tips;
  const checked = createOutputChain().run({
    text: explanation,
    intent: "AFFORDABILITY",
    facts: { evaluation: input.evaluation, housingBudgetMinor: input.housingBudgetMinor },
    locale: input.locale,
    countryCode: null,
  });
  return {
    text: checked.blocked ? explanation : checked.text,
    tips: all,
    source: "template",
    providerId: "template",
    guardrailsFired: checked.fired,
  };
}

/** Explains a verdict that code already computed. Any problem with the model's text gives the template. */
export async function explainHousing(
  input: ExplainInput,
  deps: { providers: ProviderSet; prompts: PromptRegistry },
): Promise<ExplainResult> {
  if (input.budgetLevel === "EXHAUSTED") return template(input);
  const facts = {
    evaluation: input.evaluation,
    housingBudgetMinor: input.housingBudgetMinor,
    locale: input.locale,
  };
  const prompt = render(
    deps.prompts.get<Parameters<typeof HousingExplainPrompt.user>[0]>(HousingExplainPrompt.id),
    {
      facts,
      locale: input.locale,
    },
  );
  try {
    const result = await deps.providers.forTier("CHEAP", input.budgetLevel).generateStructured({
      task: "HOUSING_EXPLAIN",
      messages: prompt.messages,
      facts,
      maxOutputTokens: 300,
      promptId: prompt.promptId,
      promptVersion: prompt.promptVersion,
      ...(input.userId === undefined ? {} : { userId: input.userId }),
      schema: HousingExplanationSchema,
      schemaName: "housing_explanation",
    });
    if (result.providerId === "heuristic") return template(input);
    const chain = createOutputChain();
    const run = (text: string) =>
      chain.run({ text, intent: "AFFORDABILITY", facts, locale: input.locale, countryCode: null });
    const main = run(result.data.explanation);
    if (main.blocked) return template(input);
    for (const tip of result.data.tips) if (run(tip).blocked) return template(input);
    return {
      text: main.text,
      tips: result.data.tips,
      source: "ai",
      providerId: result.providerId,
      guardrailsFired: main.fired,
    };
  } catch (e) {
    if (e instanceof AiError) return template(input);
    throw e;
  }
}
