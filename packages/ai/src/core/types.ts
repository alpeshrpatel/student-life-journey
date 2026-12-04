import type { AIProvider, AiTask, ChatMessage, ModelTier } from "./provider";

export type BudgetLevel = "NORMAL" | "ECONOMY" | "EXHAUSTED";
export type Facts = Record<string, unknown>;
export interface RenderedPrompt {
  messages: ChatMessage[];
  promptId: string;
  promptVersion: number;
}
/** Chooses the provider (already wrapped in its fallback chain) for a tier under a budget level. */
export interface ProviderSet {
  forTier(tier: ModelTier, level: BudgetLevel): AIProvider;
}
export interface AiCallRecord {
  userId: string | null;
  task: AiTask;
  tier: ModelTier;
  providerId: string;
  promptId: string;
  promptVersion: number;
  inputTokens: number;
  outputTokens: number;
  costMicroUsd: number;
  latencyMs: number;
  outcome: "ok" | "fallback" | "blocked" | "error";
  fallbackReason: string | null;
}
/** Implemented in apps/api (S-R1-041). Buffers records; nothing is written during the model call. */
export interface AiCallSink {
  record(entry: AiCallRecord): void;
}
/** Implemented in apps/api (S-R1-040). Synchronous: the level is loaded once per request. */
export interface BudgetPort {
  level(userId: string | undefined): BudgetLevel;
  addCost(userId: string | undefined, microUsd: number): void;
}
/** Rough token estimate: about four characters per token. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
