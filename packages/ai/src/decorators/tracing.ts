import { AiError } from "../core/errors";
import type {
  AIProvider,
  ModelTier,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
  Usage,
} from "../core/provider";
import type { AiCallRecord, AiCallSink } from "../core/types";
import { costMicroUsd } from "../providers/pricing";

export interface TracingDeps {
  sink: AiCallSink;
  now: () => number;
  tier: ModelTier;
}

/**
 * Records one `AiCallRecord` per attempt on this provider. A record holds ids, counts, cost and
 * timing only: never a prompt or a reply.
 */
export function withTracing(inner: AIProvider, deps: TracingDeps): AIProvider {
  const record = (
    req: TextRequest,
    start: number,
    result: { usage: Usage } | { error: unknown },
  ): void => {
    const failed = "error" in result;
    const usage = failed ? { inputTokens: 0, outputTokens: 0 } : result.usage;
    const kind = failed ? (result.error instanceof AiError ? result.error.kind : "UPSTREAM") : null;
    const entry: AiCallRecord = {
      userId: req.userId ?? null,
      task: req.task,
      tier: deps.tier,
      providerId: inner.id,
      promptId: req.promptId,
      promptVersion: req.promptVersion,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      costMicroUsd: failed ? 0 : costMicroUsd(inner.id, usage),
      latencyMs: Math.max(0, deps.now() - start),
      outcome: failed ? "error" : "ok",
      fallbackReason: kind,
    };
    deps.sink.record(entry);
  };

  return {
    id: inner.id,
    capabilities: inner.capabilities,
    async generateText(req: TextRequest): Promise<TextResult> {
      const start = deps.now();
      try {
        const r = await inner.generateText(req);
        record(req, start, { usage: r.usage });
        return r;
      } catch (error) {
        record(req, start, { error });
        throw error;
      }
    },
    async generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
      const start = deps.now();
      try {
        const r = await inner.generateStructured(req);
        record(req, start, { usage: r.usage });
        return r;
      } catch (error) {
        record(req, start, { error });
        throw error;
      }
    },
    async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
      const start = deps.now();
      try {
        for await (const chunk of inner.streamText(req)) {
          if (chunk.type === "done") record(req, start, { usage: chunk.usage });
          yield chunk;
        }
      } catch (error) {
        record(req, start, { error });
        throw error;
      }
    },
  };
}
