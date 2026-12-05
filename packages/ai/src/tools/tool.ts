import type { Clock } from "@slj/domain";
import type { z } from "zod";
import type { UserContext } from "../context/user-context";
import type { ToolPorts } from "./ports";

export interface Tool<I, O> {
  readonly name: string;
  readonly description: string;
  readonly input: z.ZodType<I>;
  readonly output: z.ZodType<O>;
  execute(input: I, ctx: ToolContext): Promise<O>;
}
export interface ToolContext {
  userId: string;
  userContext: UserContext;
  ports: ToolPorts;
  clock: Clock;
}
export interface ToolCall {
  name: string;
  input: unknown;
}
export interface ToolResult {
  name: string;
  ok: boolean;
  output?: unknown;
  error?: string;
  durationMs: number;
}
