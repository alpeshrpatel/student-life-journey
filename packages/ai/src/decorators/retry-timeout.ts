import { AiError } from "../core/errors";
import type {
  AIProvider,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
} from "../core/provider";

export interface RetryTimeoutOptions {
  timeoutMs: number;
  /** Extra attempts after the first. Default 1. */
  retries?: number;
  /** Wait before a retry. Default 400. */
  backoffMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const RETRYABLE = new Set(["UPSTREAM", "RATE_LIMITED", "TIMEOUT"]);
const realSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** One attempt's abort controller, joined to the caller's signal, plus a timer that can be re-armed. */
class Attempt {
  readonly controller = new AbortController();
  timedOut = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private rejectTimeout: ((e: AiError) => void) | undefined;
  readonly timeout: Promise<never>;
  private readonly onCaller = (): void => this.controller.abort();

  constructor(
    private readonly providerId: string,
    private readonly timeoutMs: number,
    private readonly caller?: AbortSignal,
  ) {
    this.timeout = new Promise<never>((_, reject) => {
      this.rejectTimeout = reject;
    });
    this.timeout.catch(() => undefined); // never an unhandled rejection
    if (caller?.aborted) this.controller.abort();
    else caller?.addEventListener("abort", this.onCaller, { once: true });
    this.arm();
  }

  get signal(): AbortSignal {
    return this.controller.signal;
  }

  arm(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timedOut = true;
      this.controller.abort();
      this.rejectTimeout?.(
        new AiError("TIMEOUT", `no response within ${this.timeoutMs} ms`, this.providerId),
      );
    }, this.timeoutMs);
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.caller?.removeEventListener("abort", this.onCaller);
  }

  /** Maps whatever the inner provider threw onto an AiError. */
  normalise(err: unknown): AiError {
    if (this.caller?.aborted) return new AiError("ABORTED", "aborted by caller", this.providerId);
    if (this.timedOut)
      return new AiError("TIMEOUT", `no response within ${this.timeoutMs} ms`, this.providerId);
    if (err instanceof AiError) return err;
    return new AiError(
      "UPSTREAM",
      err instanceof Error ? err.message : "upstream failure",
      this.providerId,
    );
  }
}

export function withRetryTimeout(inner: AIProvider, options: RetryTimeoutOptions): AIProvider {
  const retries = options.retries ?? 1;
  const backoff = options.backoffMs ?? 400;
  const sleep = options.sleep ?? realSleep;

  async function call<R>(
    signal: AbortSignal | undefined,
    run: (s: AbortSignal) => Promise<R>,
  ): Promise<R> {
    for (let n = 0; ; n++) {
      const attempt = new Attempt(inner.id, options.timeoutMs, signal);
      try {
        return await Promise.race([run(attempt.signal), attempt.timeout]);
      } catch (e) {
        const err = attempt.normalise(e);
        if (n >= retries || !RETRYABLE.has(err.kind)) throw err;
      } finally {
        attempt.stop();
      }
      await sleep(backoff);
    }
  }

  return {
    id: inner.id,
    capabilities: inner.capabilities,
    generateText: (req: TextRequest): Promise<TextResult> =>
      call(req.signal, (s) => inner.generateText({ ...req, signal: s })),
    generateStructured: <T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> =>
      call(req.signal, (s) => inner.generateStructured({ ...req, signal: s })),
    async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
      for (let n = 0; ; n++) {
        const attempt = new Attempt(inner.id, options.timeoutMs, req.signal);
        let yielded = false;
        try {
          const it = inner.streamText({ ...req, signal: attempt.signal })[Symbol.asyncIterator]();
          try {
            for (;;) {
              const step = await Promise.race([it.next(), attempt.timeout]);
              if (step.done) return;
              attempt.arm();
              yielded = true;
              yield step.value;
            }
          } finally {
            void it.return?.()?.catch(() => undefined);
          }
        } catch (e) {
          const err = attempt.normalise(e);
          if (yielded || n >= retries || !RETRYABLE.has(err.kind)) throw err;
        } finally {
          attempt.stop();
        }
        await sleep(backoff);
      }
    },
  };
}
