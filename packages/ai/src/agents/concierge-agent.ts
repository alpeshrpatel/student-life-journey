import { redactPii } from "../context/redact";
import { buildDigest } from "../context/context-builder";
import { AiError } from "../core/errors";
import type { ChatMessage, ModelTier } from "../core/provider";
import type { BudgetLevel, Facts, ProviderSet, RenderedPrompt } from "../core/types";
import { ConciergeReplyPrompt } from "../prompts/concierge-reply";
import { ConversationSummaryPrompt } from "../prompts/conversation-summary";
import type { PromptRegistry } from "../prompts/prompt-registry";
import { render } from "../prompts/types";
import { conciergeFallback } from "../providers/heuristic/concierge-replies";
import { placeCategoryFromMessage, placesReply } from "../reply-templates";
import type { Intent } from "../schemas/intent";
import type { ToolCall } from "../tools/tool";
import { BaseAgent, type AgentInput } from "./base-agent";
import { fallbackFacts } from "./fallback-facts";

/** The generalist: shopping, getting around, places and anything else. Specialists take topics from it later. */
export class ConciergeAgent extends BaseAgent {
  readonly name = "concierge" as const;
  readonly intents: readonly Intent[] = ["SHOPPING_LIST", "TRANSPORTATION", "GENERAL", "PLACES"];

  protected tier(): ModelTier {
    return "STRONG";
  }

  protected selectTools(input: AgentInput): ToolCall[] {
    if (input.intent === "PLACES") {
      return [
        {
          name: "searchEssentialPlaces",
          input: { category: placeCategoryFromMessage(input.message) },
        },
      ];
    }
    if (input.intent === "GENERAL") {
      return [
        { name: "getJourneyStatus", input: {} },
        { name: "getTopPriorities", input: { limit: 3 } },
      ];
    }
    return [{ name: "getJourneyStatus", input: {} }];
  }

  protected buildPrompt(input: AgentInput, facts: Facts): RenderedPrompt | null {
    if (input.intent === "PLACES") return null;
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

  protected fallback(input: AgentInput, facts: Facts, localFacts: Facts): string {
    const base = fallbackFacts(
      { ...facts, ...localFacts },
      input.userContext.relocation.destination,
    );
    if (input.intent === "PLACES") {
      return placesReply(
        { ...base, placeCategory: placeCategoryFromMessage(input.message) },
        input.locale,
      );
    }
    return conciergeFallback(input.intent, {
      ...base,
      transportPrefs: input.userContext.relocation.transportPrefs,
    });
  }
}

export interface SummariseInput {
  turns: ChatMessage[];
  previousSummary: string | null;
  locale: string;
  budgetLevel: BudgetLevel;
  userId?: string;
}

const SUMMARY_MAX = 600;

/** A short, redacted summary of older turns, or null when the caller should just keep the last six turns. */
export async function summariseConversation(
  input: SummariseInput,
  deps: { providers: ProviderSet; prompts: PromptRegistry },
): Promise<string | null> {
  if (input.budgetLevel === "EXHAUSTED") return null;
  const prompt = render(
    deps.prompts.get<Parameters<typeof ConversationSummaryPrompt.user>[0]>(
      ConversationSummaryPrompt.id,
    ),
    { turns: input.turns, previousSummary: input.previousSummary, locale: input.locale },
  );
  try {
    const result = await deps.providers.forTier("CHEAP", input.budgetLevel).generateText({
      task: "CONVERSATION_SUMMARY",
      messages: prompt.messages,
      facts: {},
      maxOutputTokens: 200,
      promptId: prompt.promptId,
      promptVersion: prompt.promptVersion,
      ...(input.userId === undefined ? {} : { userId: input.userId }),
    });
    if (result.providerId === "heuristic") return null;
    const text = redactPii(result.text.trim()).text.slice(0, SUMMARY_MAX).trim();
    return text === "" ? null : text;
  } catch (e) {
    if (e instanceof AiError) return null;
    throw e;
  }
}
