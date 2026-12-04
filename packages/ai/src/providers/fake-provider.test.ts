import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AiError } from "../core/errors";
import type { StreamChunk, StructuredRequest, TextRequest } from "../core/provider";
import { FakeProvider } from "./fake-provider";

const req = (over: Partial<TextRequest> = {}): TextRequest => ({
  task: "CONCIERGE_REPLY",
  messages: [{ role: "user", content: "hi" }],
  facts: {},
  maxOutputTokens: 100,
  promptId: "t",
  promptVersion: 1,
  ...over,
});
const Schema = z.object({ intent: z.enum(["GENERAL", "HOUSING"]), confidence: z.number() });
const sreq = (over: Partial<TextRequest> = {}): StructuredRequest<z.infer<typeof Schema>> => ({
  ...req(over),
  schema: Schema,
  schemaName: "Intent",
});

describe("FakeProvider", () => {
  it("AC1: streams the scripted text and ends with done", async () => {
    const p = new FakeProvider({ steps: [{ text: "Hello there." }] });
    const chunks: StreamChunk[] = [];
    for await (const c of p.streamText(req())) chunks.push(c);
    const text = chunks.map((c) => (c.type === "delta" ? c.text : "")).join("");
    expect(text).toBe("Hello there.");
    const last = chunks.at(-1);
    expect(last).toMatchObject({ type: "done", providerId: "fake" });
  });

  it("splits long text into chunks of about 12 characters", async () => {
    const p = new FakeProvider({ steps: [{ text: "a".repeat(30) }] });
    const deltas: string[] = [];
    for await (const c of p.streamText(req())) if (c.type === "delta") deltas.push(c.text);
    expect(deltas.map((d) => d.length)).toEqual([12, 12, 6]);
  });

  it("AC2: generateStructured returns parsed data", async () => {
    const p = new FakeProvider({ steps: [{ json: { intent: "GENERAL", confidence: 1 } }] });
    const r = await p.generateStructured(sreq());
    expect(r.data).toEqual({ intent: "GENERAL", confidence: 1 });
    expect(r.providerId).toBe("fake");
  });

  it("AC3: schema mismatch is INVALID_OUTPUT", async () => {
    const p = new FakeProvider({ steps: [{ json: { intent: "NOPE" } }] });
    await expect(p.generateStructured(sreq())).rejects.toMatchObject({ kind: "INVALID_OUTPUT" });
  });

  it("malformed JSON text is INVALID_OUTPUT", async () => {
    const p = new FakeProvider({ steps: [{ text: "{not json" }] });
    await expect(p.generateStructured(sreq())).rejects.toMatchObject({ kind: "INVALID_OUTPUT" });
  });

  it("an empty queue makes generateStructured throw but text fall back", async () => {
    const p = new FakeProvider();
    await expect(p.generateStructured(sreq())).rejects.toMatchObject({ kind: "INVALID_OUTPUT" });
    expect((await p.generateText(req())).text).toBe("ok");
    expect((await new FakeProvider({ fallbackText: "zzz" }).generateText(req())).text).toBe("zzz");
  });

  it("AC4: a scripted error is thrown and the call is recorded", async () => {
    const err = new AiError("TIMEOUT", "t");
    const p = new FakeProvider({ steps: [{ error: err }] });
    await expect(p.generateText(req())).rejects.toBe(err);
    expect(p.calls).toHaveLength(1);
  });

  it("a stream error is thrown before the first chunk", async () => {
    const p = new FakeProvider({ steps: [{ error: new AiError("UPSTREAM", "x") }] });
    const seen: StreamChunk[] = [];
    await expect(
      (async () => {
        for await (const c of p.streamText(req())) seen.push(c);
      })(),
    ).rejects.toMatchObject({ kind: "UPSTREAM" });
    expect(seen).toHaveLength(0);
  });

  it("AC5: an abort during delay rejects with ABORTED", async () => {
    const p = new FakeProvider({ steps: [{ text: "slow", delayMs: 1000 }] });
    const ac = new AbortController();
    setTimeout(() => ac.abort(), 10);
    await expect(p.generateText(req({ signal: ac.signal }))).rejects.toMatchObject({
      kind: "ABORTED",
    });
  });

  it("records requests in order and estimates default usage", async () => {
    const p = new FakeProvider();
    p.enqueue({ text: "abcdefgh" }, { text: "x", usage: { inputTokens: 9, outputTokens: 9 } });
    const a = await p.generateText(req({ promptId: "a" }));
    const b = await p.generateText(req({ promptId: "b" }));
    expect(p.calls.map((c) => c.promptId)).toEqual(["a", "b"]);
    expect(a.usage).toEqual({ inputTokens: 1, outputTokens: 2 });
    expect(b.usage).toEqual({ inputTokens: 9, outputTokens: 9 });
  });
});
