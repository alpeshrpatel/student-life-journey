import type { AIProvider, ModelTier } from "../core/provider";
import type { BudgetLevel, BudgetPort, ProviderSet } from "../core/types";
import { withBudget } from "../decorators/budget";
import type { BreakerRegistry } from "../decorators/circuit-breaker";
import { withCircuitBreaker } from "../decorators/circuit-breaker";
import { withFallbackChain, type AmendableSink } from "../decorators/fallback-chain";
import { withRetryTimeout } from "../decorators/retry-timeout";
import { withTracing } from "../decorators/tracing";
import { ENDPOINTS, parseChain, type ProviderSecrets } from "./chain-config";
import { HeuristicProvider } from "./heuristic-provider";
import { OpenAICompatibleProvider } from "./openai-compatible-provider";

/** Per-attempt timeouts (ADR-0008). */
export const CHAIN_TIMEOUT_MS: Record<ModelTier, number> = { CHEAP: 8_000, STRONG: 20_000 };

export interface ProviderFactoryDeps {
  cheapChain: string | undefined;
  strongChain: string | undefined;
  secrets: ProviderSecrets;
  sink: AmendableSink;
  budget: BudgetPort;
  breakers: BreakerRegistry;
  now: () => number;
  fetch?: typeof fetch;
  /** Called once per entry that was skipped (unknown key or missing secret). */
  onSkip?: (entry: string, reason: "unknown_provider" | "missing_secret") => void;
}

function buildChain(
  chain: string | undefined,
  tier: ModelTier,
  deps: ProviderFactoryDeps,
): AIProvider {
  const providers: AIProvider[] = [];
  const trace = (p: AIProvider): AIProvider =>
    withTracing(p, { sink: deps.sink, now: deps.now, tier });
  for (const entry of parseChain(chain)) {
    if (entry.providerKey === "heuristic") {
      providers.push(trace(new HeuristicProvider()));
      continue;
    }
    const endpoint = ENDPOINTS[entry.providerKey];
    const label = entry.model === null ? entry.providerKey : `${entry.providerKey}:${entry.model}`;
    if (!endpoint || entry.model === null) {
      deps.onSkip?.(label, "unknown_provider");
      continue;
    }
    const apiKey = endpoint.apiKey(deps.secrets);
    const baseUrl = endpoint.baseUrl(deps.secrets);
    if (!apiKey || !baseUrl) {
      deps.onSkip?.(label, "missing_secret");
      continue;
    }
    const raw = new OpenAICompatibleProvider({
      providerKey: entry.providerKey,
      model: entry.model,
      baseUrl,
      apiKey,
      jsonSchema: endpoint.jsonSchema,
      ...(deps.fetch ? { fetch: deps.fetch } : {}),
    });
    const guarded = withRetryTimeout(raw, { timeoutMs: CHAIN_TIMEOUT_MS[tier] });
    const broken = withCircuitBreaker(guarded, { registry: deps.breakers, now: deps.now });
    providers.push(trace(withBudget(broken, deps.budget)));
  }
  return withFallbackChain(providers, deps.sink);
}

export function createProviderSet(deps: ProviderFactoryDeps): ProviderSet {
  const cheap = buildChain(deps.cheapChain, "CHEAP", deps);
  const strong = buildChain(deps.strongChain, "STRONG", deps);
  const heuristic = withFallbackChain(
    [withTracing(new HeuristicProvider(), { sink: deps.sink, now: deps.now, tier: "CHEAP" })],
    deps.sink,
  );
  return {
    forTier(tier: ModelTier, level: BudgetLevel): AIProvider {
      if (level === "EXHAUSTED") return heuristic;
      if (level === "ECONOMY") return cheap;
      return tier === "CHEAP" ? cheap : strong;
    },
  };
}
