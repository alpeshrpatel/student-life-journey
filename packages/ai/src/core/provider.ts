import type { z } from "zod";

export type ModelTier = "CHEAP" | "STRONG";
export type AiTask =
  | "INTENT_CLASSIFY"
  | "PLAN_ENHANCE"
  | "HOUSING_EXPLAIN"
  | "LISTING_EXTRACT"
  | "CONCIERGE_REPLY"
  | "CONVERSATION_SUMMARY";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface TextRequest {
  task: AiTask;
  messages: ChatMessage[];
  /** Verified data the prompt was rendered from. LLM adapters ignore it; HeuristicProvider answers from it. */
  facts: Record<string, unknown>;
  maxOutputTokens: number;
  temperature?: number;
  promptId: string;
  promptVersion: number;
  /** For budget and tracing only. Never sent to a vendor. */
  userId?: string;
  signal?: AbortSignal;
}
export interface TextResult {
  text: string;
  usage: Usage;
  providerId: string;
}
export type StreamChunk =
  { type: "delta"; text: string } | { type: "done"; usage: Usage; providerId: string };
export interface StructuredRequest<T> extends TextRequest {
  schema: z.ZodType<T>;
  schemaName: string;
}
export interface StructuredResult<T> {
  data: T;
  usage: Usage;
  providerId: string;
}

export interface AIProvider {
  readonly id: string;
  readonly capabilities: { jsonSchema: boolean; streaming: boolean };
  generateText(req: TextRequest): Promise<TextResult>;
  streamText(req: TextRequest): AsyncIterable<StreamChunk>;
  generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>>;
}
