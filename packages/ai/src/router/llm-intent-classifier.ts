import { AiError } from "../core/errors";
import { render } from "../prompts/types";
import { IntentClassifyPrompt } from "../prompts/intent-classify";
import { IntentClassificationSchema, type Intent } from "../schemas/intent";
import type { ClassifierDeps, IntentClassifier } from "./rule-intent-classifier";

export const MIN_LLM_CONFIDENCE = 0.6;

export const LlmIntentClassifier: IntentClassifier = {
  usesModel: true,
  async classify(message: string, deps: ClassifierDeps): Promise<Intent | null> {
    const prompt = render(IntentClassifyPrompt, { message, locale: deps.locale });
    try {
      const { data } = await deps.provider.generateStructured({
        task: "INTENT_CLASSIFY",
        messages: prompt.messages,
        facts: {},
        maxOutputTokens: 20,
        temperature: 0,
        promptId: prompt.promptId,
        promptVersion: prompt.promptVersion,
        ...(deps.userId === undefined ? {} : { userId: deps.userId }),
        schema: IntentClassificationSchema,
        schemaName: "intent",
      });
      if (data.confidence < MIN_LLM_CONFIDENCE) return null;
      if (data.intent === "OUT_OF_SCOPE" || data.intent === "EMERGENCY") return null;
      return data.intent;
    } catch (e) {
      if (e instanceof AiError) return null;
      throw e;
    }
  },
};
