import type { ChatMessage } from "../core/provider";
import { safetyRules } from "./shared/safety-rules";
import { wrapUntrusted } from "./shared/untrusted";
import type { PromptModule } from "./types";

export interface ConversationSummaryVars {
  turns: ChatMessage[];
  previousSummary: string | null;
  locale: string;
}

export const ConversationSummaryPrompt: PromptModule<ConversationSummaryVars> = {
  id: "conversation-summary",
  version: 1,
  task: "CONVERSATION_SUMMARY",
  system: ({ locale }) =>
    `Summarise what the user asked and what was answered, in at most 80 words. Facts only. No names, emails, addresses or numbers longer than four digits.\n\n${safetyRules(locale)}`,
  user: ({ turns, previousSummary }) =>
    `PREVIOUS SUMMARY:\n${previousSummary ?? "none"}\n\nTURNS:\n${turns
      .map((t) => `${t.role}:\n${wrapUntrusted(t.content)}`)
      .join("\n")}`,
};
