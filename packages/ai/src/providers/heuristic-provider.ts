import type { HousingEvaluation } from "@slj/domain";
import type {
  AIProvider,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
  Usage,
} from "../core/provider";
import { AiError } from "../core/errors";
import { IntentSchema } from "../schemas/intent";
import { fallbackFacts } from "../agents/fallback-facts";
import { conciergeFallback } from "./heuristic/concierge-replies";
import { amountFormatter, explainEvaluation } from "./heuristic/housing-explanation";

const ZERO: Usage = { inputTokens: 0, outputTokens: 0 };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** The last link of every chain: no network, no randomness, no clock. It answers only from `req.facts`. */
export class HeuristicProvider implements AIProvider {
  readonly id = "heuristic";
  readonly capabilities = { jsonSchema: true, streaming: true };

  private structured(req: TextRequest): unknown {
    const f = req.facts;
    switch (req.task) {
      case "INTENT_CLASSIFY":
        return { intent: "GENERAL", confidence: 0 };
      case "PLAN_ENHANCE":
        return {
          summary:
            typeof f.baselineSummary === "string" && f.baselineSummary !== ""
              ? f.baselineSummary
              : "Your plan is ready.",
          reasons: [],
          extraTasks: [],
        };
      case "HOUSING_EXPLAIN": {
        const ev = f.evaluation;
        if (
          !isRecord(ev) ||
          !isRecord(ev.monthly) ||
          !isRecord(ev.moveIn) ||
          typeof ev.currency !== "string"
        ) {
          return {
            explanation: "Enter the rent and the costs you know to see what this place costs.",
            tips: [],
          };
        }
        const locale = typeof f.locale === "string" ? f.locale : "en";
        const budget = typeof f.housingBudgetMinor === "number" ? f.housingBudgetMinor : null;
        return explainEvaluation(
          ev as unknown as HousingEvaluation,
          budget,
          amountFormatter(locale),
        );
      }
      case "LISTING_EXTRACT":
        return { fields: [], riskSignals: [] };
      case "CONCIERGE_REPLY":
      case "CONVERSATION_SUMMARY":
        return null;
    }
  }

  private plainText(req: TextRequest): string {
    switch (req.task) {
      case "CONCIERGE_REPLY": {
        const parsed = IntentSchema.safeParse(req.facts.intent);
        // Tool results arrive keyed by tool name; the templates read their own keys.
        return conciergeFallback(
          parsed.success ? parsed.data : "GENERAL",
          fallbackFacts(req.facts, null),
        );
      }
      case "CONVERSATION_SUMMARY":
        return "";
      case "INTENT_CLASSIFY":
      case "PLAN_ENHANCE":
      case "HOUSING_EXPLAIN":
      case "LISTING_EXTRACT": {
        const s = this.structured(req);
        if (isRecord(s) && typeof s.explanation === "string") return s.explanation;
        if (isRecord(s) && typeof s.summary === "string") return s.summary;
        return "";
      }
    }
  }

  generateText(req: TextRequest): Promise<TextResult> {
    return Promise.resolve({ text: this.plainText(req), usage: ZERO, providerId: this.id });
  }

  async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
    await Promise.resolve();
    const text = this.plainText(req);
    // Sentence-sized chunks: split after . ! ? or a newline, keeping the delimiter.
    for (const piece of text.match(/[^.!?\n]*[.!?\n]+\s*|[^.!?\n]+$/g) ?? []) {
      yield { type: "delta", text: piece };
    }
    yield { type: "done", usage: ZERO, providerId: this.id };
  }

  generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
    const parsed = req.schema.safeParse(this.structured(req));
    if (!parsed.success) {
      return Promise.reject(
        new AiError("INVALID_OUTPUT", `no heuristic answer for ${req.schemaName}`, this.id),
      );
    }
    return Promise.resolve({ data: parsed.data, usage: ZERO, providerId: this.id });
  }
}
