export interface SseEvent {
  event: string | null;
  data: string;
}

interface Pending {
  event: string | null;
  data: string[];
  has: boolean;
}

const fresh = (): Pending => ({ event: null, data: [], has: false });

/**
 * Parses a byte stream into SSE events. Handles \n, \r\n and \r line endings, multi-line data,
 * comments and chunk splits anywhere (including inside a UTF-8 character).
 */
export async function* parseSseStream(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncIterable<SseEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8");
  const onAbort = (): void => {
    void reader.cancel().catch(() => undefined);
  };
  if (signal?.aborted) {
    onAbort();
    return;
  }
  signal?.addEventListener("abort", onAbort, { once: true });

  let buffer = "";
  let pos = 0; // start of the first unprocessed line; we never re-scan before it
  let pending = fresh();

  // Handles one complete line; returns an event when a blank line dispatches one.
  const line = (text: string): SseEvent | null => {
    if (text === "") {
      const out = pending.has ? { event: pending.event, data: pending.data.join("\n") } : null;
      pending = fresh();
      return out;
    }
    if (text.startsWith(":")) return null;
    const colon = text.indexOf(":");
    const field = colon === -1 ? text : text.slice(0, colon);
    let value = colon === -1 ? "" : text.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") {
      pending.data.push(value);
      pending.has = true;
    } else if (field === "event") {
      pending.event = value;
      pending.has = true;
    }
    return null;
  };

  // Pulls complete lines out of the buffer. A trailing \r waits for the next chunk (it may be \r\n).
  function* drain(final: boolean): Generator<SseEvent> {
    let i = pos;
    for (;;) {
      let end = -1;
      let next = -1;
      for (let j = i; j < buffer.length; j++) {
        const c = buffer.charCodeAt(j);
        if (c === 10) {
          end = j;
          next = j + 1;
          break;
        }
        if (c === 13) {
          if (j + 1 >= buffer.length && !final) return void (pos = i); // wait: maybe \r\n
          end = j;
          next = buffer.charCodeAt(j + 1) === 10 ? j + 2 : j + 1;
          break;
        }
      }
      if (end === -1) {
        pos = i;
        return;
      }
      const ev = line(buffer.slice(i, end));
      i = next;
      if (ev) yield ev;
    }
  }

  try {
    for (;;) {
      if (signal?.aborted) return;
      const { done, value } = await reader.read();
      if (done) break;
      if (signal?.aborted) return;
      buffer = buffer.slice(pos) + decoder.decode(value, { stream: true });
      pos = 0;
      yield* drain(false);
    }
    buffer = buffer.slice(pos) + decoder.decode();
    pos = 0;
    yield* drain(true);
    if (pos < buffer.length) {
      const ev = line(buffer.slice(pos));
      if (ev) yield ev;
    }
    if (pending.has) yield { event: pending.event, data: pending.data.join("\n") };
  } finally {
    signal?.removeEventListener("abort", onAbort);
    void reader.cancel().catch(() => undefined);
  }
}

/** Yields the parsed JSON of each data line and stops at "[DONE]". Lines that are not valid JSON are skipped. */
export async function* parseOpenAiStream(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncIterable<unknown> {
  for await (const ev of parseSseStream(body, signal)) {
    const data = ev.data.trim();
    if (data === "[DONE]") return;
    if (data === "") continue;
    try {
      yield JSON.parse(data) as unknown;
    } catch {
      continue;
    }
  }
}
