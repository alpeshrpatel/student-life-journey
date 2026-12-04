import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AiError } from "../core/errors";
import type { StreamChunk, TextRequest } from "../core/provider";
import { FakeProvider } from "../providers/fake-provider";
import { withRetryTimeout } from "./retry-timeout";

const req = (over: Partial<TextRequest> = {}): TextRequest => ({
  task: "CONCIERGE_REPLY",
  messages: [{ role: "user", content: "hi" }],
  facts: {},
  maxOutputTokens: 10,
  promptId: "t",
  promptVersion: 1,
  ...over,
});
const noSleep = () => vi.fn(() => Promise.resolve());

describe("withRetryTimeout", () => {
  it("AC1: a slow call times out, retries once, then rejects TIMEOUT", async () => {
    const fake = new FakeProvider({
      steps: [
        { text: "a", delayMs: 500 },
        { text: "b", delayMs: 500 },
      ],
    });
    const p = withRetryTimeout(fake, { timeoutMs: 20, sleep: noSleep() });
    await expect(p.generateText(req())).rejects.toMatchObject({ kind: "TIMEOUT" });
    expect(fake.calls).toHaveLength(2);
  });

  it("AC2: UPSTREAM then success returns the result after one 400 ms sleep", async () => {
    const fake = new FakeProvider({
      steps: [{ error: new AiError("UPSTREAM", "x") }, { text: "fine" }],
    });
    const sleep = noSleep();
    const p = withRetryTimeout(fake, { timeoutMs: 1000, sleep });
    expect((await p.generateText(req())).text).toBe("fine");
    expect(fake.calls).toHaveLength(2);
    expect(sleep).toHaveBeenCalledExactlyOnceWith(400);
  });

  it("retries RATE_LIMITED but never gives up more than `retries` allows", async () => {
    const fake = new FakeProvider({
      steps: [1, 2, 3].map(() => ({ error: new AiError("RATE_LIMITED", "slow down") })),
    });
    const p = withRetryTimeout(fake, { timeoutMs: 1000, retries: 2, sleep: noSleep() });
    await expect(p.generateText(req())).rejects.toMatchObject({ kind: "RATE_LIMITED" });
    expect(fake.calls).toHaveLength(3);
  });

  it("AC3: INVALID_OUTPUT is not retried", async () => {
    const fake = new FakeProvider({ steps: [{ error: new AiError("INVALID_OUTPUT", "bad") }] });
    const p = withRetryTimeout(fake, { timeoutMs: 1000, sleep: noSleep() });
    await expect(p.generateText(req())).rejects.toMatchObject({ kind: "INVALID_OUTPUT" });
    expect(fake.calls).toHaveLength(1);
  });

  it("AC4: a caller abort is ABORTED and not retried", async () => {
    const fake = new FakeProvider({ steps: [{ text: "x", delayMs: 500 }, { text: "y" }] });
    const p = withRetryTimeout(fake, { timeoutMs: 1000, sleep: noSleep() });
    const ac = new AbortController();
    setTimeout(() => ac.abort(), 10);
    await expect(p.generateText(req({ signal: ac.signal }))).rejects.toMatchObject({
      kind: "ABORTED",
    });
    expect(fake.calls).toHaveLength(1);
  });

  it("wraps non-AiError failures as UPSTREAM", async () => {
    const boom = {
      id: "b",
      capabilities: { jsonSchema: false, streaming: false },
      generateText: () => Promise.reject(new Error("socket hang up")),
      streamText: (): AsyncIterable<StreamChunk> => ({
        [Symbol.asyncIterator]: () => ({
          next: () => Promise.resolve({ done: true as const, value: undefined }),
        }),
      }),
      generateStructured: () => Promise.reject(new Error("nope")),
    };
    const p = withRetryTimeout(boom, { timeoutMs: 1000, retries: 0 });
    await expect(p.generateText(req())).rejects.toMatchObject({
      kind: "UPSTREAM",
      providerId: "b",
    });
  });

  it("AC5: a stream that errors after a chunk propagates without a second call", async () => {
    const calls: number[] = [];
    const flaky = {
      id: "s",
      capabilities: { jsonSchema: false, streaming: true },
      generateText: () => Promise.reject(new Error("unused")),
      generateStructured: () => Promise.reject(new Error("unused")),
      streamText: (): AsyncIterable<StreamChunk> => {
        calls.push(1);
        const queue: (() => Promise<IteratorResult<StreamChunk>>)[] = [
          () => Promise.resolve({ done: false, value: { type: "delta", text: "hi" } }),
          () => Promise.reject(new AiError("UPSTREAM", "mid-stream")),
        ];
        return { [Symbol.asyncIterator]: () => ({ next: () => queue.shift()!() }) };
      },
    };
    const p = withRetryTimeout(flaky, { timeoutMs: 1000, sleep: noSleep() });
    const got: StreamChunk[] = [];
    await expect(
      (async () => {
        for await (const c of p.streamText(req())) got.push(c);
      })(),
    ).rejects.toMatchObject({ kind: "UPSTREAM" });
    expect(got).toHaveLength(1);
    expect(calls).toHaveLength(1);
  });

  it("a stream that fails before its first chunk is retried", async () => {
    const fake = new FakeProvider({
      steps: [{ error: new AiError("UPSTREAM", "x") }, { text: "hello" }],
    });
    const p = withRetryTimeout(fake, { timeoutMs: 1000, sleep: noSleep() });
    let text = "";
    for await (const c of p.streamText(req())) if (c.type === "delta") text += c.text;
    expect(text).toBe("hello");
    expect(fake.calls).toHaveLength(2);
  });

  it("a stream that stalls before the first chunk times out", async () => {
    const fake = new FakeProvider({ steps: [{ text: "a", delayMs: 500 }] });
    const p = withRetryTimeout(fake, { timeoutMs: 20, retries: 0 });
    await expect(
      (async () => {
        for await (const _ of p.streamText(req())) void _;
      })(),
    ).rejects.toMatchObject({ kind: "TIMEOUT" });
  });

  it("passes id and capabilities through and clears timers after success", async () => {
    vi.useFakeTimers();
    try {
      const fake = new FakeProvider({ id: "zed", steps: [{ json: { n: 1 } }] });
      const p = withRetryTimeout(fake, { timeoutMs: 1000 });
      expect(p.id).toBe("zed");
      expect(p.capabilities).toEqual(fake.capabilities);
      const r = await p.generateStructured({
        ...req(),
        schema: z.object({ n: z.number() }),
        schemaName: "N",
      });
      expect(r.data.n).toBe(1);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
