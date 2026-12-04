import type { Facts } from "../core/types";
import type { Tool, ToolCall, ToolContext, ToolResult } from "./tool";

export class ToolRegistry {
  private readonly tools = new Map<string, Tool<unknown, unknown>>();

  register<I, O>(tool: Tool<I, O>): void {
    if (this.tools.has(tool.name)) throw new Error(`Tool "${tool.name}" is already registered`);
    this.tools.set(tool.name, tool);
  }

  has(name: string): boolean {
    return this.tools.has(name);
  }

  list(): { name: string; description: string }[] {
    return [...this.tools.values()].map((t) => ({ name: t.name, description: t.description }));
  }

  /** Validates input, runs, validates output, measures duration. Never throws. */
  async execute(call: ToolCall, ctx: ToolContext): Promise<ToolResult> {
    const started = ctx.clock.now();
    const done = (r: { ok: true; output: unknown } | { ok: false; error: string }): ToolResult => ({
      name: call.name,
      durationMs: Math.max(0, ctx.clock.now() - started),
      ...r,
    });
    const tool = this.tools.get(call.name);
    if (!tool) return done({ ok: false, error: "unknown_tool" });
    const input = tool.input.safeParse(call.input);
    if (!input.success) return done({ ok: false, error: "invalid_input" });
    try {
      const raw = await tool.execute(input.data, ctx);
      const output = tool.output.safeParse(raw);
      return output.success
        ? done({ ok: true, output: output.data })
        : done({ ok: false, error: "invalid_output" });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return done({ ok: false, error: `tool_error: ${message}`.slice(0, 200) });
    }
  }

  /** Runs calls one after another (ports may share a database connection); results keep the call order. */
  async executeAll(calls: ToolCall[], ctx: ToolContext): Promise<ToolResult[]> {
    const results: ToolResult[] = [];
    for (const call of calls) results.push(await this.execute(call, ctx));
    return results;
  }
}

/** Merges successful outputs into facts keyed by tool name; failed tools are listed under `unavailable`. */
export function toFacts(results: ToolResult[]): Facts {
  const facts: Facts = {};
  const unavailable: string[] = [];
  for (const r of results) {
    if (r.ok) facts[r.name] = r.output;
    else unavailable.push(r.name);
  }
  if (unavailable.length > 0) facts.unavailable = unavailable;
  return facts;
}
