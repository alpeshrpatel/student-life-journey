import { safetyRules } from "./shared/safety-rules";
import { wrapUntrusted } from "./shared/untrusted";
import type { PromptModule } from "./types";

export interface ConciergeReplyVars {
  agentName: string;
  digest: string;
  facts: Record<string, unknown>;
  summary: string | null;
  message: string;
  locale: string;
}

/** The shared chat prompt: the planning, housing and concierge agents all render it. */
export const ConciergeReplyPrompt: PromptModule<ConciergeReplyVars> = {
  id: "concierge-reply",
  version: 1,
  task: "CONCIERGE_REPLY",
  system: ({ agentName, locale }) =>
    `You are the ${agentName} helper inside a relocation app for people moving to a new city. You help with practical, non-academic tasks.\n\n${safetyRules(locale)}\n\nReply in at most 120 words. Start with the single next action. Refer to tasks by their exact titles from FACTS.`,
  user: ({ digest, facts, summary, message }) =>
    `CONTEXT:\n${digest}\n\nFACTS:\n${JSON.stringify(facts)}\n\n${summary ? `EARLIER CONVERSATION SUMMARY:\n${summary}\n\n` : ""}QUESTION:\n${wrapUntrusted(message)}`,
};
