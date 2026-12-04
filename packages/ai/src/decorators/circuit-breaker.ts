import { AiError } from "../core/errors";
import type {
  AIProvider,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
} from "../core/provider";

/** `openUntil` is 0 while the circuit is closed. */
export interface BreakerState {
  failures: number;
  openUntil: number;
}

/** Shared state per provider id. Lives in module memory, so it is per Worker isolate: best effort by design. */
export class BreakerRegistry {
  private readonly states = new Map<string, BreakerState>();

  get(providerId: string): BreakerState {
    let s = this.states.get(providerId);
    if (!s) {
      s = { failures: 0, openUntil: 0 };
      this.states.set(providerId, s);
    }
    return s;
  }

  reset(): void {
    this.states.clear();
  }
}

export interface CircuitBreakerOptions {
  registry: BreakerRegistry;
  now: () => number;
  /** Consecutive failures that open the circuit. Default 5. */
  threshold?: number;
  /** How long it stays open. Default 60 000 ms. */
  openMs?: number;
}

const COUNTED = new Set(["UPSTREAM", "TIMEOUT", "RATE_LIMITED"]);

export function withCircuitBreaker(inner: AIProvider, options: CircuitBreakerOptions): AIProvider {
  const threshold = options.threshold ?? 5;
  const openMs = options.openMs ?? 60_000;
  const state = (): BreakerState => options.registry.get(inner.id);

  /** Throws CIRCUIT_OPEN while open; once the wait is over, lets calls through (half-open). */
  function gate(): void {
    const s = state();
    if (s.openUntil > 0 && options.now() < s.openUntil) {
      throw new AiError("CIRCUIT_OPEN", "provider circuit is open", inner.id);
    }
  }
  function success(): void {
    const s = state();
    s.failures = 0;
    s.openUntil = 0;
  }
  function failure(err: unknown): void {
    if (!(err instanceof AiError) || !COUNTED.has(err.kind)) return;
    const s = state();
    s.failures += 1;
    if (s.failures >= threshold) s.openUntil = options.now() + openMs;
  }

  async function guarded<R>(run: () => Promise<R>): Promise<R> {
    gate();
    try {
      const r = await run();
      success();
      return r;
    } catch (e) {
      failure(e);
      throw e;
    }
  }

  return {
    id: inner.id,
    capabilities: inner.capabilities,
    generateText: (req: TextRequest): Promise<TextResult> => guarded(() => inner.generateText(req)),
    generateStructured: <T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> =>
      guarded(() => inner.generateStructured(req)),
    async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
      gate();
      try {
        yield* inner.streamText(req);
      } catch (e) {
        failure(e);
        throw e;
      }
      success();
    },
  };
}
