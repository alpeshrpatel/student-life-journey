import { afterEach, describe, expect, it, vi } from "vitest";
import { AiError } from "../core/errors";
import type { AIProvider, StreamChunk, TextRequest } from "../core/provider";
import type { AiCallRecord, BudgetLevel, BudgetPort } from "../core/types";
import { BreakerRegistry } from "../decorators/circuit-breaker";
import { withFallbackChain, type AmendableSink } from "../decorators/fallback-chain";
import { FakeProvider } from "./fake-provider";
import { parseChain } from "./chain-config";
import { CHAIN_TIMEOUT_MS, createProviderSet, type ProviderFactoryDeps } from "./provider-factory";

const req = (over: Partial<TextRequest> = {}): TextRequest => ({
  task: "CONCIERGE_REPLY",
  messages: [{ role: "user", content: "hi" }],
  facts: { intent: "GENERAL", destination: "Oslo" },
  maxOutputTokens: 50,
  promptId: "t",
  promptVersion: 1,
  userId: "u",
  ...over,
});
class Sink implements AmendableSink {
  records: AiCallRecord[] = [];
  record(e: AiCallRecord): void {
    this.records.push(e);
  }
  amendLast(patch: Pick<AiCallRecord, "outcome" | "fallbackReason">): void {
    for (let i = this.records.length - 1; i >= 0; i--) {
      if (this.records[i]?.outcome === "ok") {
        this.records[i] = { ...this.records[i]!, ...patch };
        return;
      }
    }
  }
}
const budget = (level: BudgetLevel = "NORMAL"): BudgetPort => ({
  level: () => level,
  addCost: () => undefined,
});
function deps(over: Partial<ProviderFactoryDeps> = {}): ProviderFactoryDeps & { sink: Sink } {
  return {
    cheapChain: undefined,
    strongChain: undefined,
    secrets: {},
    sink: new Sink(),
    budget: budget(),
    breakers: new BreakerRegistry(),
    now: () => Date.now(),
    ...over,
  } as ProviderFactoryDeps & { sink: Sink };
}
const okBody = (text: string) =>
  new Response(
    JSON.stringify({
      choices: [{ message: { content: text } }],
      usage: { prompt_tokens: 10, completion_tokens: 2 },
    }),
  );

afterEach(() => vi.useRealTimers());

describe("parseChain", () => {
  it("AC5: splits on the first colon only and appends heuristic", () => {
    expect(parseChain("workers-ai:@cf/meta/llama-3.1-8b-instruct-fp8-fast")).toEqual([
      { providerKey: "workers-ai", model: "@cf/meta/llama-3.1-8b-instruct-fp8-fast" },
      { providerKey: "heuristic", model: null },
    ]);
  });
  it("empty, whitespace and undefined values are just heuristic; entries after heuristic are dropped", () => {
    for (const v of [undefined, "", "   ", " , "])
      expect(parseChain(v)).toEqual([{ providerKey: "heuristic", model: null }]);
    expect(parseChain("heuristic,openai:gpt-5-mini").map((e) => e.providerKey)).toEqual([
      "heuristic",
    ]);
    expect(
      parseChain("openai:gpt-5-mini, gemini:gemini-3.5-flash-lite ,heuristic").map(
        (e) => e.providerKey,
      ),
    ).toEqual(["openai", "gemini", "heuristic"]);
  });
});

describe("createProviderSet", () => {
  it("AC1: with nothing configured both tiers are the heuristic chain, and a request is answered", async () => {
    const set = createProviderSet(deps());
    for (const tier of ["CHEAP", "STRONG"] as const) {
      const p = set.forTier(tier, "NORMAL");
      expect(p.id).toBe("chain(heuristic)");
      expect((await p.generateText(req())).text).toContain("for Oslo");
    }
  });

  it("AC2: a chain with only one secret keeps just that provider and the heuristic", () => {
    const skipped: string[] = [];
    const set = createProviderSet(
      deps({
        strongChain: "openai:gpt-5-mini,gemini:gemini-3.5-flash-lite,heuristic",
        secrets: { OPENAI_API_KEY: "k" },
        onSkip: (e, r) => skipped.push(`${e}/${r}`),
      }),
    );
    expect(set.forTier("STRONG", "NORMAL").id).toBe("chain(openai:gpt-5-mini>heuristic)");
    expect(skipped).toEqual(["gemini:gemini-3.5-flash-lite/missing_secret"]);
  });

  it("unknown provider keys are skipped, never an error", () => {
    const skipped: string[] = [];
    const set = createProviderSet(
      deps({
        cheapChain: "mystery:model,workers-ai:@cf/x",
        secrets: {},
        onSkip: (e, r) => skipped.push(`${e}/${r}`),
      }),
    );
    expect(set.forTier("CHEAP", "NORMAL").id).toBe("chain(heuristic)");
    expect(skipped).toEqual(["mystery:model/unknown_provider", "workers-ai:@cf/x/missing_secret"]);
  });

  it("AC3: a failing first provider falls back, and the answering record is relabelled", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response("", { status: 503 })));
    const d = deps({
      strongChain: "openai:gpt-5-mini",
      secrets: { OPENAI_API_KEY: "k" },
      fetch: fetchMock as unknown as typeof fetch,
    });
    const set = createProviderSet(d);
    const r = await set.forTier("STRONG", "NORMAL").generateText(req());
    expect(r.providerId).toBe("heuristic");
    expect(fetchMock).toHaveBeenCalledTimes(2); // the first attempt and its one retry
    const kinds = d.sink.records.map((x) => [x.providerId, x.outcome, x.fallbackReason]);
    expect(kinds).toEqual([
      ["openai:gpt-5-mini", "error", "UPSTREAM"],
      ["heuristic", "fallback", "UPSTREAM"],
    ]);
  });

  it("a healthy first provider answers with an ok record and no fallback", async () => {
    const d = deps({
      cheapChain: "openai:gpt-5-nano",
      secrets: { OPENAI_API_KEY: "k" },
      fetch: (() => Promise.resolve(okBody("Hello"))) as unknown as typeof fetch,
    });
    const r = await createProviderSet(d).forTier("CHEAP", "NORMAL").generateText(req());
    expect(r.text).toBe("Hello");
    expect(d.sink.records.map((x) => x.outcome)).toEqual(["ok"]);
    expect(d.sink.records[0]).toMatchObject({
      tier: "CHEAP",
      providerId: "openai:gpt-5-nano",
      inputTokens: 10,
    });
  });

  it("AC4: ECONOMY gives the CHEAP chain for STRONG, EXHAUSTED gives the heuristic only", () => {
    const set = createProviderSet(
      deps({
        cheapChain: "openai:gpt-5-nano",
        strongChain: "openai:gpt-5-mini",
        secrets: { OPENAI_API_KEY: "k" },
      }),
    );
    expect(set.forTier("STRONG", "NORMAL").id).toBe("chain(openai:gpt-5-mini>heuristic)");
    expect(set.forTier("STRONG", "ECONOMY").id).toBe("chain(openai:gpt-5-nano>heuristic)");
    expect(set.forTier("CHEAP", "ECONOMY").id).toBe("chain(openai:gpt-5-nano>heuristic)");
    expect(set.forTier("STRONG", "EXHAUSTED").id).toBe("chain(heuristic)");
  });

  it("an exhausted budget never reaches the paid provider even if the chain is asked for", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(okBody("paid")));
    const set = createProviderSet(
      deps({
        strongChain: "openai:gpt-5-mini",
        secrets: { OPENAI_API_KEY: "k" },
        budget: budget("EXHAUSTED"),
        fetch: fetchMock as unknown as typeof fetch,
      }),
    );
    const r = await set.forTier("STRONG", "NORMAL").generateText(req());
    expect(r.providerId).toBe("heuristic");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("the CHEAP chain times out after 8 s and the STRONG chain after 20 s", async () => {
    expect(CHAIN_TIMEOUT_MS).toEqual({ CHEAP: 8000, STRONG: 20000 });
    vi.useFakeTimers();
    for (const [tier, ms] of [
      ["CHEAP", 8000],
      ["STRONG", 20000],
    ] as const) {
      const fetchMock = vi.fn(
        (_u: unknown, init: { signal?: AbortSignal }) =>
          new Promise<Response>((_, reject) =>
            init.signal?.addEventListener("abort", () => reject(new Error("aborted"))),
          ),
      );
      const d = deps({
        cheapChain: "openai:gpt-5-nano",
        strongChain: "openai:gpt-5-mini",
        secrets: { OPENAI_API_KEY: "k" },
        fetch: fetchMock as unknown as typeof fetch,
        breakers: new BreakerRegistry(),
        now: () => Date.now(),
      });
      const done = createProviderSet(d).forTier(tier, "NORMAL").generateText(req());
      await vi.advanceTimersByTimeAsync(ms - 1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1 + 400); // timeout, then the 400 ms backoff, then the retry
      expect(fetchMock).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(ms);
      expect((await done).providerId).toBe("heuristic");
    }
  });
});

describe("withFallbackChain", () => {
  const streamOf = (chunks: StreamChunk[], failAfter?: AiError): AIProvider => ({
    id: "s",
    capabilities: { jsonSchema: false, streaming: true },
    generateText: () => Promise.reject(new Error("unused")),
    generateStructured: () => Promise.reject(new Error("unused")),
    streamText: () => {
      const queue = [...chunks];
      let failed = false;
      return {
        [Symbol.asyncIterator]: () => ({
          next: () => {
            const c = queue.shift();
            if (c) return Promise.resolve({ done: false, value: c });
            if (failAfter && !failed) {
              failed = true;
              return Promise.reject(failAfter);
            }
            return Promise.resolve({ done: true, value: undefined });
          },
        }),
      };
    },
  });
  const collect = async (p: AIProvider): Promise<StreamChunk[]> => {
    const out: StreamChunk[] = [];
    for await (const c of p.streamText(req())) out.push(c);
    return out;
  };

  it("AC6: a stream that fails after its first chunk does not fall back", async () => {
    const second = new FakeProvider({ id: "second", steps: [{ text: "from second" }] });
    const chain = withFallbackChain(
      [streamOf([{ type: "delta", text: "a" }], new AiError("UPSTREAM", "mid")), second],
      new Sink(),
    );
    await expect(collect(chain)).rejects.toMatchObject({ kind: "UPSTREAM" });
    expect(second.calls).toHaveLength(0);
  });

  it("a stream that fails before any chunk falls back to the next provider", async () => {
    const second = new FakeProvider({ id: "second", steps: [{ text: "from second" }] });
    const chain = withFallbackChain(
      [new FakeProvider({ steps: [{ error: new AiError("TIMEOUT", "t") }] }), second],
      new Sink(),
    );
    const text = (await collect(chain)).map((c) => (c.type === "delta" ? c.text : "")).join("");
    expect(text).toBe("from second");
  });

  it("ABORTED is never retried on the next provider, and all-fail throws the last error", async () => {
    const second = new FakeProvider({ steps: [{ text: "x" }] });
    await expect(
      withFallbackChain(
        [new FakeProvider({ steps: [{ error: new AiError("ABORTED", "a") }] }), second],
        new Sink(),
      ).generateText(req()),
    ).rejects.toMatchObject({ kind: "ABORTED" });
    expect(second.calls).toHaveLength(0);
    const both = withFallbackChain(
      [
        new FakeProvider({ steps: [{ error: new AiError("TIMEOUT", "a") }] }),
        new FakeProvider({ steps: [{ error: new AiError("UPSTREAM", "b") }] }),
      ],
      new Sink(),
    );
    await expect(both.generateText(req())).rejects.toMatchObject({ kind: "UPSTREAM" });
  });

  it("generateStructured falls back too and the chain reports combined capabilities", async () => {
    const { z } = await import("zod");
    const chain = withFallbackChain(
      [
        new FakeProvider({ steps: [{ error: new AiError("INVALID_OUTPUT", "bad") }] }),
        new FakeProvider({ id: "b", steps: [{ json: { a: 1 } }] }),
      ],
      new Sink(),
    );
    const r = await chain.generateStructured({
      ...req(),
      schema: z.object({ a: z.number() }),
      schemaName: "A",
    });
    expect(r.data).toEqual({ a: 1 });
    expect(chain.id).toBe("chain(fake>b)");
    expect(chain.capabilities).toEqual({ jsonSchema: true, streaming: true });
  });
});
