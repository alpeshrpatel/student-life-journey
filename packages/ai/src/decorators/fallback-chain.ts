import { AiError } from "../core/errors";
import type {
  AIProvider,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
} from "../core/provider";
import type { AiCallRecord, AiCallSink } from "../core/types";

/** A sink that can relabel the last successful record (the API's buffered sink can). */
export type AmendableSink = AiCallSink & {
  amendLast?: (patch: Pick<AiCallRecord, "outcome" | "fallbackReason">) => void;
};

/**
 * Tries providers in order. Any `AiError` except ABORTED moves to the next one; when a later provider
 * answers, its record is relabelled `fallback` with the first error's kind. A stream falls back only
 * if the failing provider has not yielded a chunk yet.
 */
export function withFallbackChain(providers: AIProvider[], sink: AmendableSink): AIProvider {
  if (providers.length === 0) throw new Error("A fallback chain needs at least one provider");
  const ids = providers.map((p) => p.id);
  const first = providers[0]!;
  const amend = (firstKind: string | null): void => {
    if (firstKind !== null) sink.amendLast?.({ outcome: "fallback", fallbackReason: firstKind });
  };
  const asAiError = (e: unknown): AiError =>
    e instanceof AiError
      ? e
      : new AiError("UPSTREAM", e instanceof Error ? e.message : "upstream failure");

  async function run<R>(call: (p: AIProvider) => Promise<R>): Promise<R> {
    let firstKind: string | null = null;
    let last: AiError | null = null;
    for (const p of providers) {
      try {
        const r = await call(p);
        amend(firstKind);
        return r;
      } catch (e) {
        const err = asAiError(e);
        if (err.kind === "ABORTED") throw err;
        firstKind ??= err.kind;
        last = err;
      }
    }
    throw last ?? new AiError("UPSTREAM", "no provider answered");
  }

  return {
    id: `chain(${ids.join(">")})`,
    capabilities: {
      jsonSchema: providers.some((p) => p.capabilities.jsonSchema),
      streaming: providers.some((p) => p.capabilities.streaming),
    },
    generateText: (req: TextRequest): Promise<TextResult> => run((p) => p.generateText(req)),
    generateStructured: <T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> =>
      run((p) => p.generateStructured(req)),
    async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
      let firstKind: string | null = null;
      let last: AiError | null = null;
      for (const p of providers) {
        let started = false;
        try {
          for await (const chunk of p.streamText(req)) {
            started = true;
            if (chunk.type === "done") amend(firstKind);
            yield chunk;
          }
          return;
        } catch (e) {
          const err = asAiError(e);
          if (started || err.kind === "ABORTED") throw err;
          firstKind ??= err.kind;
          last = err;
        }
      }
      throw last ?? new AiError("UPSTREAM", `no provider answered (${first.id})`);
    },
  };
}
