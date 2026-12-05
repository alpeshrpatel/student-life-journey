import { z } from "zod";
import { AiError } from "../core/errors";
import type {
  AIProvider,
  ChatMessage,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
  Usage,
} from "../core/provider";
import { estimateTokens } from "../core/types";
import { parseOpenAiStream } from "./sse-parser";

export interface OpenAICompatibleOptions {
  /** "openai" | "gemini" | "workers-ai" | … */
  providerKey: string;
  model: string;
  /** No trailing slash. */
  baseUrl: string;
  apiKey: string;
  /** capabilities.jsonSchema */
  jsonSchema: boolean;
  /** Injected in tests. */
  fetch?: typeof fetch;
}

const ChoiceSchema = z.object({
  message: z.object({ content: z.string().nullable().optional() }).optional(),
  delta: z.object({ content: z.string().nullable().optional() }).optional(),
});
const UsageSchema = z
  .object({ prompt_tokens: z.number().optional(), completion_tokens: z.number().optional() })
  .nullish();
const CompletionSchema = z.object({
  choices: z.array(ChoiceSchema).optional(),
  usage: UsageSchema,
});

const inputEstimate = (messages: ChatMessage[]): number =>
  estimateTokens(messages.map((m) => m.content).join(""));
const sum = (a: Usage, b: Usage): Usage => ({
  inputTokens: a.inputTokens + b.inputTokens,
  outputTokens: a.outputTokens + b.outputTokens,
});
const stripFence = (text: string): string => {
  const m = /^\s*```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/i.exec(text);
  return (m?.[1] ?? text).trim();
};

/** Speaks the Chat Completions wire format: OpenAI, Gemini, Workers AI, Groq and local models. */
export class OpenAICompatibleProvider implements AIProvider {
  readonly id: string;
  readonly capabilities: { jsonSchema: boolean; streaming: boolean };
  private readonly doFetch: typeof fetch;

  constructor(private readonly options: OpenAICompatibleOptions) {
    this.id = `${options.providerKey}:${options.model}`;
    this.capabilities = { jsonSchema: options.jsonSchema, streaming: true };
    this.doFetch = options.fetch ?? ((...args) => fetch(...args));
  }

  /** `userId` and `facts` are never part of the body. */
  private body(req: TextRequest, messages: ChatMessage[], extra: Record<string, unknown>): string {
    return JSON.stringify({
      model: this.options.model,
      messages,
      max_tokens: req.maxOutputTokens,
      temperature: req.temperature ?? 0.3,
      ...extra,
    });
  }

  private async post(body: string, signal: AbortSignal | undefined): Promise<Response> {
    let res: Response;
    try {
      res = await this.doFetch(`${this.options.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.apiKey}`,
          "Content-Type": "application/json",
        },
        body,
        ...(signal ? { signal } : {}),
      });
    } catch (e) {
      if (signal?.aborted || (e instanceof Error && e.name === "AbortError")) {
        throw new AiError("ABORTED", "request aborted", this.id);
      }
      throw new AiError("UPSTREAM", "network error", this.id);
    }
    if (res.ok) return res;
    if (res.status === 429)
      throw new AiError("RATE_LIMITED", "rate limited by the provider", this.id);
    throw new AiError("UPSTREAM", `provider returned HTTP ${res.status}`, this.id);
  }

  private async completion(
    req: TextRequest,
    messages: ChatMessage[],
    extra: Record<string, unknown> = {},
  ) {
    const res = await this.post(this.body(req, messages, { ...extra, stream: false }), req.signal);
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new AiError("UPSTREAM", "provider sent an unreadable response", this.id);
    }
    const parsed = CompletionSchema.safeParse(json);
    if (!parsed.success)
      throw new AiError("UPSTREAM", "provider response had an unexpected shape", this.id);
    const text = parsed.data.choices?.[0]?.message?.content ?? "";
    const u = parsed.data.usage;
    const usage: Usage = {
      inputTokens: u?.prompt_tokens ?? inputEstimate(messages),
      outputTokens: u?.completion_tokens ?? estimateTokens(text),
    };
    return { text, usage };
  }

  async generateText(req: TextRequest): Promise<TextResult> {
    const { text, usage } = await this.completion(req, req.messages);
    return { text, usage, providerId: this.id };
  }

  async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
    let res: Response;
    try {
      res = await this.post(
        this.body(req, req.messages, { stream: true, stream_options: { include_usage: true } }),
        req.signal,
      );
    } catch (e) {
      // A vendor that rejects stream_options gets one more try without it.
      if (!(e instanceof AiError && e.kind === "UPSTREAM" && e.message.endsWith("HTTP 400")))
        throw e;
      res = await this.post(this.body(req, req.messages, { stream: true }), req.signal);
    }
    if (!res.body) throw new AiError("UPSTREAM", "provider sent no stream", this.id);
    let text = "";
    let usage: Usage | null = null;
    try {
      for await (const raw of parseOpenAiStream(res.body, req.signal)) {
        const chunk = CompletionSchema.safeParse(raw);
        if (!chunk.success) continue;
        const delta = chunk.data.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta !== "") {
          text += delta;
          yield { type: "delta", text: delta };
        }
        const u = chunk.data.usage;
        if (u) {
          usage = { inputTokens: u.prompt_tokens ?? 0, outputTokens: u.completion_tokens ?? 0 };
        }
      }
    } catch (e) {
      if (e instanceof AiError) throw e;
      throw new AiError("UPSTREAM", "stream failed", this.id);
    }
    if (req.signal?.aborted) throw new AiError("ABORTED", "request aborted", this.id);
    yield {
      type: "done",
      usage: usage ?? {
        inputTokens: inputEstimate(req.messages),
        outputTokens: estimateTokens(text),
      },
      providerId: this.id,
    };
  }

  async generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
    const jsonSchema = z.toJSONSchema(req.schema);
    let messages: ChatMessage[] = req.messages;
    let responseFormat: Record<string, unknown>;
    if (this.options.jsonSchema) {
      responseFormat = {
        type: "json_schema",
        json_schema: { name: req.schemaName, strict: true, schema: jsonSchema },
      };
    } else {
      responseFormat = { type: "json_object" };
      const note = `Reply with one JSON object that matches this JSON Schema: ${JSON.stringify(jsonSchema)}`;
      const sys = messages.findIndex((m) => m.role === "system");
      messages =
        sys === -1
          ? [{ role: "system", content: note }, ...messages]
          : messages.map((m, i) => (i === sys ? { ...m, content: `${m.content}\n\n${note}` } : m));
    }
    let usage: Usage = { inputTokens: 0, outputTokens: 0 };
    let lastError = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const sent: ChatMessage[] =
        attempt === 0
          ? messages
          : [
              ...messages,
              {
                role: "user",
                content: `Your previous reply was invalid: ${lastError.slice(0, 300)}. Reply with corrected JSON only.`,
              },
            ];
      const { text, usage: used } = await this.completion(req, sent, {
        response_format: responseFormat,
      });
      usage = sum(usage, used);
      let json: unknown;
      try {
        json = JSON.parse(stripFence(text));
      } catch {
        lastError = "the reply was not valid JSON";
        continue;
      }
      const parsed = req.schema.safeParse(json);
      if (parsed.success) return { data: parsed.data, usage, providerId: this.id };
      lastError = parsed.error.message;
    }
    throw new AiError("INVALID_OUTPUT", `output did not match ${req.schemaName}`, this.id);
  }
}
