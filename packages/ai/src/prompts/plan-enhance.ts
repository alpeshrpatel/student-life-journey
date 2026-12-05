import type { PlanPhase } from "@slj/domain";
import { safetyRules } from "./shared/safety-rules";
import type { PromptModule } from "./types";

export interface PlanEnhanceVars {
  digest: string;
  tasks: { templateKey: string; title: string; phase: PlanPhase }[];
  locale: string;
}

export const PlanEnhancePrompt: PromptModule<PlanEnhanceVars> = {
  id: "plan-enhance",
  version: 1,
  task: "PLAN_ENHANCE",
  system: ({ locale }) =>
    `You personalise a relocation checklist. You may rewrite reasons and suggest at most five extra tasks. You may not remove or rename tasks.\n\n${safetyRules(locale)}\n\nExtra tasks must be practical, non-academic, contain no prices, no brand names and no links.`,
  user: ({ digest, tasks }) =>
    `CONTEXT:\n${digest}\n\nBASELINE TASKS (templateKey | title | phase):\n${tasks.map((t) => `${t.templateKey} | ${t.title} | ${t.phase}`).join("\n")}`,
};
