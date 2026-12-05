import { ContextBuilder } from "./context/context-builder";
import type { UserContext } from "./context/user-context";
import type { ChatMessage } from "./core/provider";
import type { BudgetLevel, ProviderSet } from "./core/types";
import { createDefaultAgentRegistry } from "./agents/agent-registry";
import type { AgentEvent } from "./agents/base-agent";
import type { AgentRegistry } from "./agents/agent-registry";
import type { GuardrailChain } from "./guardrails/guardrail";
import { createInputChain } from "./guardrails/input-guardrails";
import { createOutputChain } from "./guardrails/output-guardrails";
import { createDefaultPromptRegistry, type PromptRegistry } from "./prompts/prompt-registry";
import { GENERIC_SAFE_REPLY } from "./reply-templates";
import { IntentRouter, type RoutedBy } from "./router/intent-router";
import { tagTopic, type Topic } from "./router/topic-tagger";
import type { Intent } from "./schemas/intent";
import type { ToolContext } from "./tools/tool";
import { createCoreToolRegistry } from "./tools/core-tools";
import type { ToolRegistry } from "./tools/tool-registry";

export interface OrchestratorDeps {
  inputChain: GuardrailChain;
  outputChain: GuardrailChain;
  router: IntentRouter;
  agents: AgentRegistry;
  tools: ToolRegistry;
  providers: ProviderSet;
  prompts: PromptRegistry;
  contextBuilder: ContextBuilder;
}

export interface HandleMessageInput {
  message: string;
  userContext: UserContext;
  history: ChatMessage[];
  summary: string | null;
  budgetLevel: BudgetLevel;
  toolContext: ToolContext;
  signal?: AbortSignal;
}

export type OrchestratorEvent =
  | {
      type: "meta";
      intent: Intent;
      agent: string;
      routedBy: RoutedBy | "guardrail";
      topic: Topic;
      budgetLevel: BudgetLevel;
      redactedMessage: string;
    }
  | AgentEvent;

const NO_USAGE = { inputTokens: 0, outputTokens: 0 };
const unique = (items: string[]): string[] => [...new Set(items)];

/**
 * The one entry point for a chat message (Mediator): guardrails, routing, then exactly one agent.
 * Agents never call each other. It holds no state and does no I/O of its own.
 */
export class Orchestrator {
  constructor(private readonly deps: OrchestratorDeps) {}

  async *handleMessage(input: HandleMessageInput): AsyncGenerator<OrchestratorEvent> {
    const { userContext } = input;
    const locale = userContext.locale;
    const countryCode = userContext.relocation.destinationCountryCode;

    // 1. Input guardrails, always first.
    const r = this.deps.inputChain.run({ text: input.message, locale, countryCode });
    const redactedMessage = r.text;
    const metaBase = { budgetLevel: input.budgetLevel, redactedMessage };

    // 2. A blocked message ends here: no model call, no tool call.
    if (r.blocked) {
      yield {
        type: "meta",
        intent: r.blocked.intent,
        agent: "concierge",
        routedBy: "guardrail",
        topic: tagTopic(redactedMessage),
        ...metaBase,
      };
      yield { type: "delta", text: r.blocked.safeReply };
      yield {
        type: "done",
        text: r.blocked.safeReply,
        providerId: "template",
        fallbackUsed: false,
        guardrailsFired: unique([r.blocked.by]),
        usage: NO_USAGE,
      };
      return;
    }

    let sent = "";
    let metaSent = false;
    try {
      // 3–4. Route, then pick the agent; the GENERAL agent is the safety net.
      const route = await this.deps.router.route(redactedMessage, {
        providers: this.deps.providers,
        level: input.budgetLevel,
        locale,
        userId: userContext.userId,
      });
      const agent =
        this.deps.agents.forIntent(route.intent) ?? this.deps.agents.forIntent("GENERAL");
      if (!agent) throw new Error("no agent for GENERAL");

      // 5. Tell the caller what was decided before any text.
      metaSent = true;
      yield {
        type: "meta",
        intent: route.intent,
        agent: agent.name,
        routedBy: route.routedBy,
        topic: tagTopic(redactedMessage),
        ...metaBase,
      };

      // 6. Run the agent and add the input chain's findings to its final event.
      const stream = agent.run(
        {
          message: redactedMessage,
          intent: route.intent,
          userContext,
          history: input.history,
          summary: input.summary,
          locale,
          budgetLevel: input.budgetLevel,
        },
        {
          tools: this.deps.tools,
          toolContext: input.toolContext,
          providers: this.deps.providers,
          prompts: this.deps.prompts,
          outputChain: this.deps.outputChain,
          contextBuilder: this.deps.contextBuilder,
          ...(input.signal === undefined ? {} : { signal: input.signal }),
        },
      );
      for await (const event of stream) {
        if (event.type === "delta") sent += event.text;
        else if (event.type === "replace") sent = event.text;
        if (event.type === "done") {
          yield {
            ...event,
            guardrailsFired: unique([...event.guardrailsFired, ...r.fired, ...r.flags]),
          };
        } else {
          yield event;
        }
      }
    } catch {
      // Nothing escapes: the caller sees a safe reply and a done event it can log.
      if (!metaSent) {
        yield {
          type: "meta",
          intent: "GENERAL",
          agent: "concierge",
          routedBy: "default",
          topic: tagTopic(redactedMessage),
          ...metaBase,
        };
      }
      yield sent === ""
        ? { type: "delta", text: GENERIC_SAFE_REPLY }
        : { type: "replace", text: GENERIC_SAFE_REPLY, reason: "internal_error" };
      yield {
        type: "done",
        text: GENERIC_SAFE_REPLY,
        providerId: "template",
        fallbackUsed: true,
        guardrailsFired: unique([...r.fired, ...r.flags, "internal_error"]),
        usage: NO_USAGE,
      };
    }
  }
}

/** Defaults for everything but the providers. `tools` defaults to an empty registry until S-R1-047 adds the core tools. */
export function createOrchestrator(
  overrides: Pick<OrchestratorDeps, "providers"> & Partial<OrchestratorDeps>,
): Orchestrator {
  return new Orchestrator({
    inputChain: createInputChain("chat"),
    outputChain: createOutputChain(),
    router: new IntentRouter(),
    agents: createDefaultAgentRegistry(),
    tools: createCoreToolRegistry(),
    prompts: createDefaultPromptRegistry(),
    contextBuilder: new ContextBuilder(),
    ...overrides,
  });
}
