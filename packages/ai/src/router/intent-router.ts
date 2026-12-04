import type { BudgetLevel, ProviderSet } from "../core/types";
import type { Intent } from "../schemas/intent";
import { LlmIntentClassifier } from "./llm-intent-classifier";
import { RuleIntentClassifier, type IntentClassifier } from "./rule-intent-classifier";

export type RoutedBy = "rule" | "llm" | "default";
export interface RouteResult {
  intent: Intent;
  routedBy: RoutedBy;
  confidence: number;
}

/** Chain of responsibility: rules first (free), then the cheap model, then GENERAL. */
export class IntentRouter {
  constructor(
    private readonly classifiers: IntentClassifier[] = [RuleIntentClassifier, LlmIntentClassifier],
  ) {}

  async route(
    message: string,
    deps: { providers: ProviderSet; level: BudgetLevel; locale: string; userId?: string },
  ): Promise<RouteResult> {
    if (message.trim() === "") return { intent: "GENERAL", routedBy: "default", confidence: 0 };
    const provider = deps.providers.forTier("CHEAP", deps.level);
    for (const classifier of this.classifiers) {
      if (classifier.usesModel && deps.level === "EXHAUSTED") continue;
      const intent = await classifier.classify(message, {
        provider,
        locale: deps.locale,
        ...(deps.userId === undefined ? {} : { userId: deps.userId }),
      });
      if (intent !== null) {
        return classifier.usesModel
          ? { intent, routedBy: "llm", confidence: 0.6 }
          : { intent, routedBy: "rule", confidence: 1 };
      }
    }
    return { intent: "GENERAL", routedBy: "default", confidence: 0 };
  }
}
