import type { AIProvider } from "../core/provider";
import type { Intent } from "../schemas/intent";

export interface ClassifierDeps {
  provider: AIProvider;
  locale: string;
  userId?: string;
}

export interface IntentClassifier {
  /** True when classification costs a model call (skipped once the budget is exhausted). */
  readonly usesModel: boolean;
  classify(message: string, deps: ClassifierDeps): Promise<Intent | null>;
}

/** First match wins, in this order. OUT_OF_SCOPE and EMERGENCY are never produced here: input guardrails own them. */
export const INTENT_RULES: readonly { intent: Intent; patterns: readonly RegExp[] }[] = [
  {
    intent: "AFFORDABILITY",
    patterns: [
      /\bcan i afford\b/i,
      /\bafford (?:this|that|it|the)\b/i,
      /\bmove-?in costs?\b/i,
      /\btoo expensive\b/i,
      /\bwithin my budget\b/i,
      /\brent of\s*[$€£]?\s*\d/i,
      /\bhow much (?:is|will) (?:the )?(?:rent|it cost)\b/i,
    ],
  },
  {
    intent: "PLACES",
    patterns: [
      /\bnearest\b/i,
      /\bclosest\b/i,
      /\bwhere can i (?:buy|find|get)\b/i,
      /\bnear me\b/i,
      /\bpharmac(?:y|ies)\b/i,
      /\bgrocery stores?\b/i,
      /\blaund(?:ry|romat)\b/i,
      /\bclinics?\b/i,
      /\bbus stops?\b/i,
    ],
  },
  {
    intent: "TODAY_PLAN",
    patterns: [
      /\bwhat should i do (?:today|now|next|first)\b/i,
      /\bwhat(?:'s| is) next\b/i,
      /\bwhere do i (?:start|begin)\b/i,
      /\bplan for today\b/i,
      /\bwhat do i do (?:today|now|next)\b/i,
    ],
  },
  {
    intent: "TOP_TASKS",
    patterns: [
      /\bmost important\b/i,
      /\btop (?:tasks?|priorities)\b/i,
      /\bwhat matters most\b/i,
      /\bmy priorities\b/i,
      /\bbiggest priorit(?:y|ies)\b/i,
    ],
  },
  {
    intent: "FLIGHT_PREP",
    patterns: [
      /\bbefore (?:my|the) flight\b/i,
      /\bpack(?:ing)?\b/i,
      /\bairport\b/i,
      /\bbefore i (?:leave|fly)\b/i,
      /\bwhat to bring\b/i,
    ],
  },
  {
    intent: "SHOPPING_LIST",
    patterns: [
      /\bwhat should i buy\b/i,
      /\bshopping list\b/i,
      /\bgrocery list\b/i,
      /\bfirst shop\b/i,
      /\bwhat (?:do i|to) need to buy\b/i,
    ],
  },
  {
    intent: "TRANSPORTATION",
    patterns: [
      /\bget(?:ting)? around\b/i,
      /\bpublic transport(?:ation)?\b/i,
      /\btransit\b/i,
      /\bbus pass\b/i,
      /\bcommut(?:e|ing)\b/i,
      /\bbike\b/i,
    ],
  },
];

export const RuleIntentClassifier: IntentClassifier = {
  usesModel: false,
  classify(message: string): Promise<Intent | null> {
    for (const rule of INTENT_RULES) {
      if (rule.patterns.some((p) => p.test(message))) return Promise.resolve(rule.intent);
    }
    return Promise.resolve(null);
  },
};
