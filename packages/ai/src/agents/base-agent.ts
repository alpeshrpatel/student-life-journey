import { AiError } from "../core/errors";
import type { ChatMessage, ModelTier, Usage } from "../core/provider";
import type { BudgetLevel, Facts, ProviderSet, RenderedPrompt } from "../core/types";
import type { ContextBuilder } from "../context/context-builder";
import type { UserContext } from "../context/user-context";
import type { GuardrailChain } from "../guardrails/guardrail";
import { checkSentence } from "../guardrails/output-guardrails";
import type { PromptRegistry } from "../prompts/prompt-registry";
import { GENERIC_SAFE_REPLY } from "../reply-templates";
import type { Intent } from "../schemas/intent";
import type { ToolCall, ToolContext } from "../tools/tool";
import { toFacts, type ToolRegistry } from "../tools/tool-registry";
import { SentenceGate } from "./sentence-gate";

export interface AgentInput {
  /** Already redacted by the input chain. */
  message: string;
  intent: Intent;
  userContext: UserContext;
  history: ChatMessage[];
  summary: string | null;
  locale: string;
  budgetLevel: BudgetLevel;
}

export interface AgentDeps {
  tools: ToolRegistry;
  toolContext: ToolContext;
  providers: ProviderSet;
  prompts: PromptRegistry;
  outputChain: GuardrailChain;
  contextBuilder: ContextBuilder;
  signal?: AbortSignal;
}

export type AgentEvent =
  | { type: "delta"; text: string }
  | { type: "replace"; text: string; reason: string }
  | {
      type: "done";
      text: string;
      providerId: string;
      fallbackUsed: boolean;
      guardrailsFired: string[];
      usage: Usage;
    };

export const GENERIC_SAFE_LINE = GENERIC_SAFE_REPLY;
const NO_USAGE: Usage = { inputTokens: 0, outputTokens: 0 };

/**
 * Template method: tools → facts → prompt → provider stream → sentence gate and output guardrails → events.
 * Subclasses fill in the hooks; none should need to override `run`. Never writes to a database.
 */
export abstract class BaseAgent {
  abstract readonly name: "planning" | "housing" | "concierge";
  abstract readonly intents: readonly Intent[];
  protected abstract tier(intent: Intent): ModelTier;
  protected abstract selectTools(input: AgentInput): ToolCall[];
  /** Returns null for tool-only intents; the reply is then `fallback()`. */
  protected abstract buildPrompt(input: AgentInput, facts: Facts): RenderedPrompt | null;
  /**
   * `facts` is what a vendor may see (scrubbed). `localFacts` is the unscrubbed tool output: it never leaves the
   * server, so a template may show a place name from it.
   */
  protected abstract fallback(input: AgentInput, facts: Facts, localFacts: Facts): string;

  async *run(input: AgentInput, deps: AgentDeps): AsyncGenerator<AgentEvent> {
    const aborted = (): boolean => deps.signal?.aborted === true;
    const countryCode = input.userContext.relocation.destinationCountryCode;
    const guardrailsFired: string[] = [];
    let streamed = "";

    // 1. Tools → facts.
    const results = await deps.tools.executeAll(this.selectTools(input), deps.toolContext);
    const toolFacts: Facts = { ...toFacts(results), intent: input.intent };
    if (aborted()) return;

    // 3. Context and prompt.
    const built = deps.contextBuilder.build({
      userContext: input.userContext,
      facts: toolFacts,
      summary: input.summary,
      history: input.history,
      message: input.message,
    });
    const facts = built.facts;
    const agentInput: AgentInput = {
      ...input,
      history: built.history,
      summary: built.summary,
      message: built.message,
    };
    const prompt = this.buildPrompt(agentInput, facts);
    const check = (text: string) =>
      deps.outputChain.run({
        text,
        intent: input.intent,
        facts,
        locale: input.locale,
        countryCode,
      });

    const fallbackPath = function* (self: BaseAgent, usage: Usage): Generator<AgentEvent> {
      const fb = self.fallback(agentInput, facts, toolFacts);
      const r = check(fb);
      guardrailsFired.push(...r.fired);
      // A block here would be a programming error in the agent's own fallback text.
      const text = r.blocked ? GENERIC_SAFE_LINE : r.text;
      if (streamed !== "") yield { type: "replace", text, reason: "fallback" };
      else yield { type: "delta", text };
      yield {
        type: "done",
        text,
        providerId: "template",
        fallbackUsed: true,
        guardrailsFired: [...new Set(guardrailsFired)],
        usage,
      };
    };

    // 2. Tool-only intents, and the heuristic provider (budget exhausted): the agent's own template is better
    //    than a generic one because it knows which tool facts to show.
    if (
      prompt === null ||
      deps.providers.forTier(this.tier(input.intent), input.budgetLevel).id === "heuristic"
    ) {
      const r = check(this.fallback(agentInput, facts, toolFacts));
      const text = r.blocked ? GENERIC_SAFE_LINE : r.text;
      yield { type: "delta", text };
      yield {
        type: "done",
        text,
        providerId: "template",
        fallbackUsed: false,
        guardrailsFired: [...new Set(r.fired)],
        usage: NO_USAGE,
      };
      return;
    }

    // 4. Stream from the provider, stoppable when a sentence is blocked.
    const stop = new AbortController();
    const onAbort = (): void => stop.abort();
    deps.signal?.addEventListener("abort", onAbort, { once: true });
    const provider = deps.providers.forTier(this.tier(input.intent), input.budgetLevel);
    const gate = new SentenceGate();
    let full = "";
    let providerId = provider.id;
    let usage = NO_USAGE;
    let blocked = false;

    const sentence = function* (s: string): Generator<AgentEvent> {
      if (s.trim() === "") {
        streamed += s;
        return;
      }
      const verdict = checkSentence(s, {
        intent: input.intent,
        facts,
        locale: input.locale,
        countryCode,
      });
      if (verdict.action === "block") {
        const by = check(s).blocked?.by;
        if (by !== undefined) guardrailsFired.push(by);
        blocked = true;
        return;
      }
      streamed += s;
      yield { type: "delta", text: s };
    };

    try {
      const stream = provider.streamText({
        task: "CONCIERGE_REPLY",
        messages: prompt.messages,
        facts,
        maxOutputTokens: 500,
        promptId: prompt.promptId,
        promptVersion: prompt.promptVersion,
        userId: input.userContext.userId,
        signal: stop.signal,
      });
      for await (const chunk of stream) {
        if (aborted()) return;
        if (chunk.type === "done") {
          usage = chunk.usage;
          providerId = chunk.providerId;
          continue;
        }
        full += chunk.text;
        for (const s of gate.push(chunk.text)) {
          yield* sentence(s);
          if (blocked) break;
        }
        if (blocked) {
          stop.abort();
          break;
        }
      }
      if (!blocked) {
        const rest = gate.flush();
        if (rest !== "") yield* sentence(rest);
      }
    } catch (e) {
      if (aborted() || (e instanceof AiError && e.kind === "ABORTED" && !blocked)) return;
      if (!(e instanceof AiError) && !blocked) throw e;
      // Any provider failure (the chain already tried every provider) falls back.
      if (!blocked) blocked = true;
    } finally {
      deps.signal?.removeEventListener("abort", onAbort);
    }
    if (aborted()) return;

    // Blocked sentence, provider failure or an empty answer: deterministic fallback.
    if (blocked || full.trim() === "") {
      yield* fallbackPath(this, usage);
      return;
    }

    // 6. Whole-reply check.
    const r = check(full);
    guardrailsFired.push(...r.fired);
    if (r.blocked) {
      yield* fallbackPath(this, usage);
      return;
    }
    if (r.text !== streamed) yield { type: "replace", text: r.text, reason: "guardrail repair" };
    yield {
      type: "done",
      text: r.text,
      providerId,
      fallbackUsed: false,
      guardrailsFired: [...new Set(guardrailsFired)],
      usage,
    };
  }
}
