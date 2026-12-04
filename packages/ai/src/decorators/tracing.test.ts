import { describe, expect, it } from "vitest";
import { AiError } from "../core/errors";
import type { TextRequest } from "../core/provider";
import type { AiCallRecord, AiCallSink } from "../core/types";
import { FakeProvider } from "../providers/fake-provider";
import { withTracing } from "./tracing";

const MARKER = "ZX-SECRET-MARKER";
const req: TextRequest = {
  task: "CONCIERGE_REPLY",
  messages: [{ role: "user", content: `prompt ${MARKER}` }],
  facts: { m: MARKER },
  maxOutputTokens: 10,
  promptId: "concierge",
  promptVersion: 3,
  userId: "u1",
};
function setup(steps: ConstructorParameters<typeof FakeProvider>[0]) {
  const records: AiCallRecord[] = [];
  const sink: AiCallSink = { record: (e) => void records.push(e) };
  let t = 100;
  const fake = new FakeProvider({ id: "openai:gpt-5-mini", ...steps });
  return { records, p: withTracing(fake, { sink, now: () => (t += 40), tier: "CHEAP" }) };
}

describe("withTracing", () => {
  it("AC1: a success makes one complete record", async () => {
    const { p, records } = setup({
      steps: [{ text: `reply ${MARKER}`, usage: { inputTokens: 1500, outputTokens: 300 } }],
    });
    await p.generateText(req);
    expect(records).toEqual([
      {
        userId: "u1",
        task: "CONCIERGE_REPLY",
        tier: "CHEAP",
        providerId: "openai:gpt-5-mini",
        promptId: "concierge",
        promptVersion: 3,
        inputTokens: 1500,
        outputTokens: 300,
        costMicroUsd: 975,
        latencyMs: 40,
        outcome: "ok",
        fallbackReason: null,
      },
    ]);
  });

  it("AC2: a failure records outcome error with the kind and rethrows", async () => {
    const { p, records } = setup({ steps: [{ error: new AiError("RATE_LIMITED", "slow") }] });
    await expect(p.generateText(req)).rejects.toMatchObject({ kind: "RATE_LIMITED" });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      outcome: "error",
      fallbackReason: "RATE_LIMITED",
      inputTokens: 0,
      outputTokens: 0,
      costMicroUsd: 0,
    });
  });

  it("AC4: no record field holds prompt or reply text", async () => {
    const { p, records } = setup({
      steps: [{ text: `reply ${MARKER}` }, { error: new AiError("UPSTREAM", MARKER) }],
    });
    const { userId: _omit, ...anon } = req;
    void _omit;
    await p.generateText(anon);
    await p.generateText(req).catch(() => undefined);
    expect(records).toHaveLength(2);
    expect(JSON.stringify(records)).not.toContain(MARKER);
    expect(records[0]?.userId).toBeNull();
  });

  it("a stream records once, at done, and an early failure records once", async () => {
    const a = setup({ steps: [{ text: "x".repeat(40) }] });
    const seen: number[] = [];
    for await (const c of a.p.streamText(req)) seen.push(c.type === "done" ? a.records.length : 0);
    expect(a.records).toHaveLength(1);
    expect(seen.slice(0, -1).every((n) => n === 0)).toBe(true);
    const b = setup({ steps: [{ error: new AiError("TIMEOUT", "t") }] });
    await expect(
      (async () => {
        for await (const _ of b.p.streamText(req)) void _;
      })(),
    ).rejects.toBeDefined();
    expect(b.records).toHaveLength(1);
    expect(b.records[0]).toMatchObject({ outcome: "error", fallbackReason: "TIMEOUT" });
  });

  it("structured calls are recorded too", async () => {
    const { p, records } = setup({ steps: [{ json: { a: 1 } }] });
    const { z } = await import("zod");
    await p.generateStructured({ ...req, schema: z.object({ a: z.number() }), schemaName: "A" });
    expect(records).toHaveLength(1);
  });
});
