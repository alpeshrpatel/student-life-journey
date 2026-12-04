import type { Usage } from "../core/provider";

export interface Price {
  inputPerMTokUsd: number;
  outputPerMTokUsd: number;
}

/**
 * USD per million tokens, keyed by provider id. Source: 00_PROGRESS_LOG.md §3.3, 2026-11-14.
 * Every `workers-ai:*` id is 0 / 0 (covered by the free daily allocation; S-R1-061 revisits).
 */
export const PRICES: Record<string, Price> = {
  "openai:gpt-5-nano": { inputPerMTokUsd: 0.05, outputPerMTokUsd: 0.4 },
  "openai:gpt-5-mini": { inputPerMTokUsd: 0.25, outputPerMTokUsd: 2.0 },
  "gemini:gemini-3.5-flash-lite": { inputPerMTokUsd: 0.3, outputPerMTokUsd: 2.5 },
};

/** tokens × USD per million tokens is numerically micro-USD; summed and rounded up. Unknown ids cost 0. */
export function costMicroUsd(providerId: string, usage: Usage): number {
  if (providerId.startsWith("workers-ai:")) return 0;
  const price = PRICES[providerId];
  if (!price) return 0;
  // Round away floating-point noise before the ceiling (1500 × 0.25 must not become 376).
  const raw =
    usage.inputTokens * price.inputPerMTokUsd + usage.outputTokens * price.outputPerMTokUsd;
  return Math.ceil(Math.round(raw * 1e6) / 1e6);
}
