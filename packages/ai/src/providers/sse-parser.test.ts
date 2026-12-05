import { describe, expect, it } from "vitest";
import { parseOpenAiStream, parseSseStream, type SseEvent } from "./sse-parser";

const enc = new TextEncoder();
function streamOf(...chunks: (string | Uint8Array)[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(c) {
      for (const x of chunks) c.enqueue(typeof x === "string" ? enc.encode(x) : x);
      c.close();
    },
  });
}
async function collect<T>(it: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const x of it) out.push(x);
  return out;
}
const bytewise = (s: string): Uint8Array[] =>
  Array.from(enc.encode(s)).map((b) => Uint8Array.of(b));

const SAMPLE = 'data: {"a":1}\n\ndata: {"a":2}\n\ndata: [DONE]\n\n';

describe("parseOpenAiStream", () => {
  it("AC1: yields JSON payloads and stops at [DONE]", async () => {
    expect(await collect(parseOpenAiStream(streamOf(SAMPLE)))).toEqual([{ a: 1 }, { a: 2 }]);
  });
  it("AC2: byte-by-byte chunks give the same output", async () => {
    expect(await collect(parseOpenAiStream(streamOf(...bytewise(SAMPLE))))).toEqual([
      { a: 1 },
      { a: 2 },
    ]);
  });
  it("AC3: a multi-byte character split across chunks survives", async () => {
    const bytes = enc.encode('data: {"t":"café"}\n\n');
    const cut = bytes.indexOf(0xc3) + 1;
    const out = await collect(parseOpenAiStream(streamOf(bytes.slice(0, cut), bytes.slice(cut))));
    expect(out).toEqual([{ t: "café" }]);
  });
  it("AC5: non-JSON data lines are skipped", async () => {
    const out = await collect(parseOpenAiStream(streamOf('data: oops\n\ndata: {"a":3}\n\n')));
    expect(out).toEqual([{ a: 3 }]);
  });
  it("[DONE] with trailing spaces still ends the stream", async () => {
    const out = await collect(
      parseOpenAiStream(streamOf('data: {"a":1}\n\ndata: [DONE]  \n\ndata: {"a":2}\n\n')),
    );
    expect(out).toEqual([{ a: 1 }]);
  });
});

describe("parseSseStream", () => {
  it("AC4: handles CRLF and ignores comments", async () => {
    const out = await collect(
      parseSseStream(streamOf(": keep-alive\r\ndata: one\r\n\r\ndata: two\r\n\r\n")),
    );
    expect(out).toEqual([
      { event: null, data: "one" },
      { event: null, data: "two" },
    ]);
  });
  it("handles CRLF split between chunks and bare CR", async () => {
    expect(await collect(parseSseStream(streamOf("data: a\r", "\n\r", "\ndata: b\r\r")))).toEqual([
      { event: null, data: "a" },
      { event: null, data: "b" },
    ]);
  });
  it("multi-line data is joined with a newline", async () => {
    expect(await collect(parseSseStream(streamOf("data: x\ndata: y\n\n")))).toEqual([
      { event: null, data: "x\ny" },
    ]);
  });
  it("event field is captured", async () => {
    expect(await collect(parseSseStream(streamOf("event: delta\ndata:z\n\n")))).toEqual([
      { event: "delta", data: "z" },
    ]);
  });
  it("strips exactly one space after the colon", async () => {
    expect(await collect(parseSseStream(streamOf("data:  two\n\n")))).toEqual([
      { event: null, data: " two" },
    ]);
  });
  it("emits the final event without a trailing blank line and an empty data line", async () => {
    expect(await collect(parseSseStream(streamOf("data: last")))).toEqual([
      { event: null, data: "last" },
    ]);
    expect(await collect(parseSseStream(streamOf("data:\n\n")))).toEqual([
      { event: null, data: "" },
    ]);
  });
  it("AC6: an abort ends iteration and cancels the reader", async () => {
    let cancelled = false;
    const ac = new AbortController();
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(enc.encode("data: first\n\n"));
      },
      cancel() {
        cancelled = true;
      },
    });
    const got: SseEvent[] = [];
    for await (const ev of parseSseStream(body, ac.signal)) {
      got.push(ev);
      ac.abort();
    }
    expect(got).toHaveLength(1);
    await new Promise((r) => setTimeout(r, 5));
    expect(cancelled).toBe(true);
  });
  it("an already-aborted signal yields nothing", async () => {
    const ac = new AbortController();
    ac.abort();
    expect(await collect(parseSseStream(streamOf("data: x\n\n"), ac.signal))).toEqual([]);
  });
});
