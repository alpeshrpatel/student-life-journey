import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { StreamChunk, StructuredRequest, TextRequest } from "../core/provider";
import { OpenAICompatibleProvider } from "./openai-compatible-provider";
import { costMicroUsd } from "./pricing";

const KEY = "sk-test-SECRET-KEY-123";
const req = (over: Partial<TextRequest> = {}): TextRequest => ({
  task: "CONCIERGE_REPLY",
  messages: [
    { role: "system", content: "SYS" },
    { role: "user", content: "hello" },
  ],
  facts: { secret: "FACT-MARKER" },
  maxOutputTokens: 50,
  promptId: "t",
  promptVersion: 1,
  userId: "USER-MARKER",
  ...over,
});
interface Sent {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  raw: string;
}
const completion = (content: string | null, usage?: object) =>
  new Response(
    JSON.stringify({ choices: [{ message: { content } }], ...(usage ? { usage } : {}) }),
    { status: 200 },
  );
const sse = (...lines: string[]) =>
  new Response(
    new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(lines.join("")));
        c.close();
      },
    }),
    { status: 200 },
  );
const data = (o: unknown) => `data: ${JSON.stringify(o)}\n\n`;

function make(responses: (Response | Error)[], opts: { jsonSchema?: boolean } = {}) {
  const sent: Sent[] = [];
  const queue = [...responses];
  const fakeFetch = ((url: string, init: RequestInit) => {
    const raw = init.body as string;
    sent.push({
      url,
      headers: init.headers as Record<string, string>,
      body: JSON.parse(raw) as Record<string, unknown>,
      raw,
    });
    const next = queue.shift();
    if (!next) return Promise.reject(new Error("no scripted response"));
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
  }) as unknown as typeof fetch;
  const p = new OpenAICompatibleProvider({
    providerKey: "openai",
    model: "gpt-5-mini",
    baseUrl: "https://api.example.test/v1",
    apiKey: KEY,
    jsonSchema: opts.jsonSchema ?? true,
    fetch: fakeFetch,
  });
  return { p, sent };
}
const Schema = z.object({ intent: z.enum(["GENERAL", "HOUSING"]) });
const sreq = (): StructuredRequest<z.infer<typeof Schema>> => ({
  ...req(),
  schema: Schema,
  schemaName: "Intent",
});

describe("OpenAICompatibleProvider", () => {
  it("AC1: generateText returns text, usage and the provider id, and never sends userId or facts", async () => {
    const { p, sent } = make([completion("Hi there", { prompt_tokens: 12, completion_tokens: 3 })]);
    const r = await p.generateText(req());
    expect(r).toEqual({
      text: "Hi there",
      usage: { inputTokens: 12, outputTokens: 3 },
      providerId: "openai:gpt-5-mini",
    });
    expect(sent[0]?.url).toBe("https://api.example.test/v1/chat/completions");
    expect(sent[0]?.headers.Authorization).toBe(`Bearer ${KEY}`);
    expect(sent[0]?.body).toMatchObject({
      model: "gpt-5-mini",
      max_tokens: 50,
      temperature: 0.3,
      stream: false,
    });
    expect(sent[0]?.raw).not.toContain("USER-MARKER");
    expect(sent[0]?.raw).not.toContain("FACT-MARKER");
  });

  it("missing usage falls back to an estimate; null content and empty choices give empty text", async () => {
    const { p } = make([
      completion("abcdefgh"),
      completion(null),
      new Response(JSON.stringify({ choices: [] }), { status: 200 }),
    ]);
    expect((await p.generateText(req())).usage).toEqual({ inputTokens: 2, outputTokens: 2 });
    expect((await p.generateText(req())).text).toBe("");
    expect((await p.generateText(req())).text).toBe("");
  });

  it("AC2: a five-chunk stream plus a usage chunk", async () => {
    const parts = ["Hel", "lo ", "the", "re", "!"];
    const { p, sent } = make([
      sse(
        ...parts.map((t) => data({ choices: [{ delta: { content: t } }] })),
        data({ choices: [], usage: { prompt_tokens: 20, completion_tokens: 5 } }),
        "data: [DONE]\n\n",
      ),
    ]);
    const chunks: StreamChunk[] = [];
    for await (const c of p.streamText(req())) chunks.push(c);
    expect(chunks.map((c) => (c.type === "delta" ? c.text : "")).join("")).toBe("Hello there!");
    expect(chunks.at(-1)).toEqual({
      type: "done",
      usage: { inputTokens: 20, outputTokens: 5 },
      providerId: "openai:gpt-5-mini",
    });
    expect(sent[0]?.body).toMatchObject({ stream: true, stream_options: { include_usage: true } });
  });

  it("a stream without [DONE] or usage still ends with an estimated done", async () => {
    const { p } = make([sse(data({ choices: [{ delta: { content: "abcd" } }] }))]);
    const chunks: StreamChunk[] = [];
    for await (const c of p.streamText(req())) chunks.push(c);
    expect(chunks.at(-1)).toMatchObject({ type: "done", usage: { outputTokens: 1 } });
  });

  it("a vendor that rejects stream_options with 400 is retried once without it", async () => {
    const { p, sent } = make([
      new Response("bad", { status: 400 }),
      sse(data({ choices: [{ delta: { content: "ok" } }] }), "data: [DONE]\n\n"),
    ]);
    const chunks: StreamChunk[] = [];
    for await (const c of p.streamText(req())) chunks.push(c);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.body.stream_options).toBeUndefined();
    expect(chunks[0]).toEqual({ type: "delta", text: "ok" });
  });

  it("AC3: invalid then valid JSON takes exactly two calls and sums usage; invalid twice is INVALID_OUTPUT", async () => {
    const { p, sent } = make([
      completion("not json", { prompt_tokens: 10, completion_tokens: 2 }),
      completion('{"intent":"HOUSING"}', { prompt_tokens: 14, completion_tokens: 4 }),
    ]);
    const r = await p.generateStructured(sreq());
    expect(r.data).toEqual({ intent: "HOUSING" });
    expect(r.usage).toEqual({ inputTokens: 24, outputTokens: 6 });
    expect(sent).toHaveLength(2);
    const last = (sent[1]?.body.messages as { role: string; content: string }[]).at(-1);
    expect(last).toMatchObject({ role: "user" });
    expect(last?.content).toContain("Your previous reply was invalid");

    const bad = make([completion('{"intent":"NOPE"}'), completion("{}")]);
    await expect(bad.p.generateStructured(sreq())).rejects.toMatchObject({
      kind: "INVALID_OUTPUT",
    });
    expect(bad.sent).toHaveLength(2);
  });

  it("with jsonSchema the request carries a strict json_schema format", async () => {
    const { p, sent } = make([completion('{"intent":"GENERAL"}')]);
    await p.generateStructured(sreq());
    expect(sent[0]?.body.response_format).toMatchObject({
      type: "json_schema",
      json_schema: { name: "Intent", strict: true },
    });
  });

  it("AC4: without jsonSchema the request uses json_object and the system message carries the schema", async () => {
    const { p, sent } = make([completion('{"intent":"GENERAL"}')], { jsonSchema: false });
    await p.generateStructured(sreq());
    expect(sent[0]?.body.response_format).toEqual({ type: "json_object" });
    const sys = (sent[0]?.body.messages as { role: string; content: string }[])[0];
    expect(sys?.content).toContain("Reply with one JSON object that matches this JSON Schema");
    expect(sys?.content).toContain("GENERAL");
  });

  it("fenced JSON is accepted", async () => {
    const { p } = make([completion('```json\n{"intent":"GENERAL"}\n```')]);
    expect((await p.generateStructured(sreq())).data).toEqual({ intent: "GENERAL" });
  });

  it("AC5: 429 is RATE_LIMITED, 503 is UPSTREAM, 404 is UPSTREAM with the status, an aborted signal is ABORTED", async () => {
    await expect(
      make([new Response("", { status: 429 })]).p.generateText(req()),
    ).rejects.toMatchObject({ kind: "RATE_LIMITED" });
    await expect(
      make([new Response("", { status: 503 })]).p.generateText(req()),
    ).rejects.toMatchObject({ kind: "UPSTREAM" });
    await expect(
      make([new Response("", { status: 404 })]).p.generateText(req()),
    ).rejects.toMatchObject({ kind: "UPSTREAM" });
    const e404 = await make([new Response("", { status: 404 })])
      .p.generateText(req())
      .catch((e: unknown) => e);
    expect((e404 as Error).message).toContain("404");
    const ac = new AbortController();
    ac.abort();
    const abortErr = Object.assign(new Error("aborted"), { name: "AbortError" });
    await expect(make([abortErr]).p.generateText(req({ signal: ac.signal }))).rejects.toMatchObject(
      { kind: "ABORTED" },
    );
    await expect(make([new Error("socket hang up")]).p.generateText(req())).rejects.toMatchObject({
      kind: "UPSTREAM",
    });
  });

  it("AC6: no thrown error mentions the API key or the request body", async () => {
    const failures: (Response | Error)[] = [
      new Response(`echo ${KEY}`, { status: 500 }),
      new Response("", { status: 429 }),
      new Error(`boom ${KEY}`),
    ];
    for (const f of failures) {
      const err = await make([f])
        .p.generateText(req())
        .catch((e: unknown) => e);
      expect(String((err as Error).message)).not.toContain(KEY);
      expect(String((err as Error).message)).not.toContain("hello");
    }
  });
});

describe("costMicroUsd", () => {
  it("AC7: 1500 in and 300 out on gpt-5-mini is 975", () => {
    expect(costMicroUsd("openai:gpt-5-mini", { inputTokens: 1500, outputTokens: 300 })).toBe(975);
  });
  it("rounds up, treats workers-ai and unknown ids as free", () => {
    expect(costMicroUsd("openai:gpt-5-nano", { inputTokens: 1, outputTokens: 1 })).toBe(1);
    expect(
      costMicroUsd("workers-ai:@cf/meta/llama", { inputTokens: 9999, outputTokens: 9999 }),
    ).toBe(0);
    expect(costMicroUsd("nope:model", { inputTokens: 5, outputTokens: 5 })).toBe(0);
    expect(
      costMicroUsd("gemini:gemini-3.5-flash-lite", { inputTokens: 1000, outputTokens: 1000 }),
    ).toBe(2800);
  });
});
