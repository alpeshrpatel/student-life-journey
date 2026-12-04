import type { AIProvider, AiTask, ModelTier, Usage } from "./provider";

/** How much of the monthly AI budget is left. Drives routing to cheaper tiers. */
export type BudgetLevel = "NORMAL" | "ECONOMY" | "EXHAUSTED";

/** Verified data that tools gathered; prompts are rendered from it and the heuristic provider answers from it. */
export type Facts = Record<string, unknown>;

export interface RenderedPrompt {
  promptId: string;
  promptVersion: number;
  system: string;
  user: string;
}

export interface ProviderSet {
  cheap: AIProvider;
  strong: AIProvider;
  heuristic: AIProvider;
}

export interface AiCallRecord {
  task: AiTask;
  tier: ModelTier;
  providerId: string;
  promptId: string;
  promptVersion: number;
  userId?: string;
  usage: Usage;
  latencyMs: number;
  ok: boolean;
  errorKind?: string;
  fallbackUsed: boolean;
}

export interface AiCallSink {
  record(call: AiCallRecord): void | Promise<void>;
}

export interface BudgetPort {
  level(): Promise<BudgetLevel>;
  record(costMicroUsd: number): Promise<void>;
}

/** Rough token estimate: about four characters per token. */
export const estimateTokens = (text: string): number => Math.ceil(text.length / 4);
