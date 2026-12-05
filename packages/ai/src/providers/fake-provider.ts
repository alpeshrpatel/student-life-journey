import { AiError } from "../core/errors";
import type {
  AIProvider,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
  Usage,
} from "../core/provider";
import { estimateTokens } from "../core/types";

export type FakeStep =
  | { text: string; usage?: Usage; delayMs?: number }
  | { json: unknown; usage?: Usage }
  | { error: AiError };

export interface FakeProviderOptions {
  id?: string;
  capabilities?: { jsonSchema: boolean; streaming: boolean };
  steps?: FakeStep[];
  fallbackText?: string;
}

const CHUNK = 12;

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AiError("ABORTED", "aborted"));
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new AiError("ABORTED", "aborted"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** A scripted provider for tests and evals: each call consumes the next step. */
export class FakeProvider implements AIProvider {
  readonly id: string;
  readonly capabilities: { jsonSchema: boolean; streaming: boolean };
  readonly calls: TextRequest[] = [];
  private readonly steps: FakeStep[];
  private readonly fallbackText: string;

  constructor(options: FakeProviderOptions = {}) {
    this.id = options.id ?? "fake";
    this.capabilities = options.capabilities ?? { jsonSchema: true, streaming: true };
    this.steps = [...(options.steps ?? [])];
    this.fallbackText = options.fallbackText ?? "ok";
  }

  enqueue(...steps: FakeStep[]): void {
    this.steps.push(...steps);
  }

  private inputTokens(req: TextRequest): number {
    return estimateTokens(req.messages.map((m) => m.content).join(""));
  }

  private usageFor(req: TextRequest, text: string, given?: Usage): Usage {
    return given ?? { inputTokens: this.inputTokens(req), outputTokens: estimateTokens(text) };
  }

  /** Records the call, takes the next step, throws a scripted error and honours the delay. */
  private async next(req: TextRequest): Promise<FakeStep | undefined> {
    this.calls.push(req);
    const step = this.steps.shift();
    if (step && "error" in step) throw step.error;
    if (step && "delayMs" in step && step.delayMs !== undefined)
      await wait(step.delayMs, req.signal);
    return step;
  }

  async generateText(req: TextRequest): Promise<TextResult> {
    const step = await this.next(req);
    const text = this.textOf(step);
    return {
      text,
      usage: this.usageFor(req, text, step && "usage" in step ? step.usage : undefined),
      providerId: this.id,
    };
  }

  async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
    const step = await this.next(req);
    const text = this.textOf(step);
    for (let i = 0; i < text.length; i += CHUNK) {
      yield { type: "delta", text: text.slice(i, i + CHUNK) };
    }
    yield {
      type: "done",
      usage: this.usageFor(req, text, step && "usage" in step ? step.usage : undefined),
      providerId: this.id,
    };
  }

  async generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
    const step = await this.next(req);
    if (!step) throw new AiError("INVALID_OUTPUT", "no scripted step", this.id);
    let raw: unknown;
    if ("json" in step) {
      raw = step.json;
    } else if ("text" in step) {
      try {
        raw = JSON.parse(step.text);
      } catch {
        throw new AiError("INVALID_OUTPUT", "scripted text is not valid JSON", this.id);
      }
    } else {
      throw new AiError("INVALID_OUTPUT", "no scripted step", this.id);
    }
    const parsed = req.schema.safeParse(raw);
    if (!parsed.success) {
      throw new AiError("INVALID_OUTPUT", `output does not match ${req.schemaName}`, this.id);
    }
    const text = JSON.stringify(raw);
    return {
      data: parsed.data,
      usage: this.usageFor(req, text, step.usage),
      providerId: this.id,
    };
  }

  private textOf(step: FakeStep | undefined): string {
    if (!step) return this.fallbackText;
    if ("text" in step) return step.text;
    if ("json" in step) return JSON.stringify(step.json);
    return this.fallbackText;
  }
}
