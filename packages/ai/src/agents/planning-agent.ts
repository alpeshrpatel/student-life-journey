import type { PlanPhase, TaskCategory } from "@slj/domain";
import { buildDigest, type ContextBuilder } from "../context/context-builder";
import type { UserContext } from "../context/user-context";
import { AiError } from "../core/errors";
import type { ModelTier } from "../core/provider";
import type { BudgetLevel, Facts, ProviderSet, RenderedPrompt } from "../core/types";
import { ConciergeReplyPrompt } from "../prompts/concierge-reply";
import { PlanEnhancePrompt } from "../prompts/plan-enhance";
import type { PromptRegistry } from "../prompts/prompt-registry";
import { render } from "../prompts/types";
import { conciergeFallback } from "../providers/heuristic/concierge-replies";
import type { Intent } from "../schemas/intent";
import { PlanEnhancementSchema, type PlanEnhancement } from "../schemas/plan-enhancement";
import type { ToolCall } from "../tools/tool";
import { BaseAgent, type AgentInput } from "./base-agent";
import { fallbackFacts } from "./fallback-facts";
import { applyPlanEnhancementRules, type PlanBaseline } from "./plan-enhancement-rules";

export class PlanningAgent extends BaseAgent {
  readonly name = "planning" as const;
  readonly intents: readonly Intent[] = ["TODAY_PLAN", "TOP_TASKS", "FLIGHT_PREP"];

  protected tier(): ModelTier {
    return "STRONG";
  }

  protected selectTools(input: AgentInput): ToolCall[] {
    if (input.intent === "TOP_TASKS") return [{ name: "getTopPriorities", input: { limit: 5 } }];
    if (input.intent === "FLIGHT_PREP") {
      return [
        { name: "getJourneyStatus", input: {} },
        { name: "getOpenTasks", input: { phase: "BEFORE_ARRIVAL" } },
      ];
    }
    return [
      { name: "getJourneyStatus", input: {} },
      { name: "getTopPriorities", input: { limit: 3 } },
    ];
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
    return conciergeFallback(
      input.intent,
      fallbackFacts(facts, input.userContext.relocation.destination),
    );
  }
}

export interface PlanEnhanceInput {
  userContext: UserContext;
  baseline: PlanBaseline & {
    tasks: {
      templateKey: string;
      title: string;
      reason: string;
      phase: PlanPhase;
      category: TaskCategory;
    }[];
  };
  locale: string;
  budgetLevel: BudgetLevel;
}

export interface PlanEnhanceResult {
  enhancement: PlanEnhancement;
  providerId: string;
  /** False when the baseline stands unchanged. */
  applied: boolean;
}

/** Personalises the baseline plan. Only reasons and up to five extra tasks may change; failures leave the baseline. */
export async function enhancePlan(
  input: PlanEnhanceInput,
  deps: { providers: ProviderSet; prompts: PromptRegistry; contextBuilder: ContextBuilder },
): Promise<PlanEnhanceResult> {
  const unchanged: PlanEnhanceResult = {
    enhancement: { summary: input.baseline.summary, reasons: [], extraTasks: [] },
    providerId: "heuristic",
    applied: false,
  };
  const { digest } = deps.contextBuilder.build({
    userContext: input.userContext,
    facts: {},
    summary: null,
    history: [],
    message: "",
  });
  const prompt = render(
    deps.prompts.get<Parameters<typeof PlanEnhancePrompt.user>[0]>(PlanEnhancePrompt.id),
    {
      digest,
      tasks: input.baseline.tasks.map((t) => ({
        templateKey: t.templateKey,
        title: t.title,
        phase: t.phase,
      })),
      locale: input.locale,
    },
  );
  try {
    const result = await deps.providers.forTier("STRONG", input.budgetLevel).generateStructured({
      task: "PLAN_ENHANCE",
      messages: prompt.messages,
      facts: { baselineSummary: input.baseline.summary },
      maxOutputTokens: 1200,
      promptId: prompt.promptId,
      promptVersion: prompt.promptVersion,
      userId: input.userContext.userId,
      schema: PlanEnhancementSchema,
      schemaName: "plan_enhancement",
    });
    if (result.providerId === "heuristic") return unchanged;
    const { clean } = applyPlanEnhancementRules(result.data, input.baseline);
    return { enhancement: clean, providerId: result.providerId, applied: true };
  } catch (e) {
    if (e instanceof AiError) return unchanged;
    throw e;
  }
}
