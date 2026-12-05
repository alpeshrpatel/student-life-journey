import { safetyRules } from "./shared/safety-rules";
import { wrapUntrusted } from "./shared/untrusted";
import type { PromptModule } from "./types";

export interface IntentClassifyVars {
  message: string;
  locale: string;
}

const INTENT_LIST = [
  "TODAY_PLAN: what to do today or next",
  "TOP_TASKS: the most important tasks",
  "AFFORDABILITY: whether a place or cost fits the budget",
  "PLACES: finding a nearby essential place",
  "SHOPPING_LIST: what to buy first",
  "TRANSPORTATION: getting around the city",
  "FLIGHT_PREP: preparing for the flight or arrival",
  "GENERAL: anything else about the move",
].join("\n");

export const IntentClassifyPrompt: PromptModule<IntentClassifyVars> = {
  id: "intent-classify",
  version: 1,
  task: "INTENT_CLASSIFY",
  system: ({ locale }) =>
    `Classify the user's message about relocating into one intent.\nIntents:\n${INTENT_LIST}\nReply with the intent and a confidence between 0 and 1.\n\n${safetyRules(locale)}`,
  user: ({ message }) => wrapUntrusted(message),
};
