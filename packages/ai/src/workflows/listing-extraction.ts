import { toMinor, type HousingField, type RiskKey } from "@slj/domain";
import { AiError } from "../core/errors";
import type { BudgetLevel, ProviderSet } from "../core/types";
import { createInputChain } from "../guardrails/input-guardrails";
import { ListingExtractPrompt } from "../prompts/listing-extract";
import type { PromptRegistry } from "../prompts/prompt-registry";
import { render } from "../prompts/types";
import { ListingExtractionSchema, type ListingExtraction } from "../schemas/listing-extraction";
import { regexExtractListing, verifyExtraction, collapseForMatch } from "./listing-regex-extractor";

export interface ExtractedField {
  field: HousingField;
  amountMinor: number;
  evidence: string;
}
export interface ExtractionResult {
  label: string | null;
  fields: ExtractedField[];
  riskSignals: { key: RiskKey; evidence: string }[];
  source: "ai" | "regex";
  injectionSuspected: boolean;
  /** Values rejected by verification. */
  dropped: number;
}

export interface ExtractInput {
  text: string;
  currency: string;
  locale: string;
  budgetLevel: BudgetLevel;
  userId?: string;
}

const EMPTY: ExtractionResult = {
  label: null,
  fields: [],
  riskSignals: [],
  source: "regex",
  injectionSuspected: false,
  dropped: 0,
};

/** Pasted text is untrusted: the model proposes, `verifyExtraction` disposes. Nothing here fetches a URL. */
export async function extractListing(
  input: ExtractInput,
  deps: { providers: ProviderSet; prompts: PromptRegistry },
): Promise<ExtractionResult> {
  const chain = createInputChain("listing").run({
    text: input.text,
    locale: input.locale,
    countryCode: null,
  });
  if (chain.blocked) return { ...EMPTY };
  const text = chain.text;
  const injectionSuspected = chain.flags.includes("injectionSuspected");
  const finish = (
    raw: ListingExtraction,
    source: "ai" | "regex",
    dropped: number,
  ): ExtractionResult => ({
    label: validLabel(raw.label, text),
    fields: raw.fields.map((f) => ({
      field: f.field,
      amountMinor: toMinor(f.amount, input.currency),
      evidence: f.evidence,
    })),
    riskSignals: raw.riskSignals,
    source,
    injectionSuspected,
    dropped,
  });

  let dropped = 0;
  if (input.budgetLevel !== "EXHAUSTED") {
    try {
      const prompt = render(
        deps.prompts.get<Parameters<typeof ListingExtractPrompt.user>[0]>(ListingExtractPrompt.id),
        { text, locale: input.locale },
      );
      const result = await deps.providers.forTier("CHEAP", input.budgetLevel).generateStructured({
        task: "LISTING_EXTRACT",
        messages: prompt.messages,
        facts: {},
        maxOutputTokens: 500,
        temperature: 0,
        promptId: prompt.promptId,
        promptVersion: prompt.promptVersion,
        ...(input.userId === undefined ? {} : { userId: input.userId }),
        schema: ListingExtractionSchema,
        schemaName: "listing_extraction",
      });
      if (result.providerId !== "heuristic") {
        const checked = verifyExtraction(result.data, text);
        dropped += checked.dropped;
        if (checked.fields.length > 0) {
          return finish(
            {
              ...(result.data.label === undefined ? {} : { label: result.data.label }),
              ...checked,
            },
            "ai",
            dropped,
          );
        }
      }
    } catch (e) {
      if (!(e instanceof AiError)) throw e;
    }
  }
  const rx = regexExtractListing(text);
  const checked = verifyExtraction(
    {
      fields: rx.fields.slice(0, 12),
      riskSignals: rx.riskSignals.slice(0, 5),
    },
    text,
  );
  return finish(
    { fields: checked.fields, riskSignals: checked.riskSignals },
    "regex",
    dropped + checked.dropped,
  );
}

/** A label must be short and appear in the paste; otherwise there is none. */
function validLabel(label: string | undefined, pasted: string): string | null {
  if (label === undefined) return null;
  const cut = label.trim().slice(0, 80);
  if (cut.length === 0) return null;
  return collapseForMatch(pasted).includes(collapseForMatch(cut)) ? cut : null;
}
