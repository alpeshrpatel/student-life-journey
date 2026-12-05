import { safetyRules } from "./shared/safety-rules";
import type { PromptModule } from "./types";

export interface HousingExplainVars {
  facts: Record<string, unknown>;
  locale: string;
}

/** No user message and no conversation: nothing untrusted enters this prompt. */
export const HousingExplainPrompt: PromptModule<HousingExplainVars> = {
  id: "housing-explain",
  version: 1,
  task: "HOUSING_EXPLAIN",
  system: ({ locale }) =>
    `Explain a housing affordability result in two or three short sentences and up to four practical tips. The verdict is already decided; do not change it or add numbers.\n\n${safetyRules(locale)}`,
  user: ({ facts }) => `FACTS:\n${JSON.stringify(facts)}`,
};
