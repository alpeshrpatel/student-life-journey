/**
 * Buffers deltas and releases complete sentences: ending in . ! or ? followed by whitespace, or a newline.
 * A sentence includes its terminator and one following whitespace character, so the released pieces plus
 * `flush()` always rebuild the input exactly. A terminator not followed by whitespace ("3.5") is not a boundary.
 */
export class SentenceGate {
  private buffer = "";

  push(delta: string): string[] {
    this.buffer += delta;
    const out: string[] = [];
    let start = 0;
    for (let i = 0; i < this.buffer.length; i++) {
      const c = this.buffer[i];
      if (c === "\n") {
        out.push(this.buffer.slice(start, i + 1));
        start = i + 1;
      } else if (c === "." || c === "!" || c === "?") {
        const next = this.buffer[i + 1];
        if (next === undefined) break; // wait: it may be "3.5" or the end of the stream
        if (/\s/.test(next)) {
          out.push(this.buffer.slice(start, i + 2));
          start = i + 2;
          i += 1;
        }
      }
    }
    this.buffer = this.buffer.slice(start);
    return out;
  }

  /** The unfinished remainder. */
  flush(): string {
    const rest = this.buffer;
    this.buffer = "";
    return rest;
  }
}
