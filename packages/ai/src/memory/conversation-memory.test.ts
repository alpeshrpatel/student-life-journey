import { describe, expect, it } from "vitest";
import { buildMemoryView } from "./conversation-memory";

const msgs = (n: number): { role: "USER" | "ASSISTANT"; content: string }[] =>
  Array.from({ length: n }, (_, i) => ({
    role: i % 2 === 0 ? ("USER" as const) : ("ASSISTANT" as const),
    content: `m${i}`,
  }));
const state = (total: number, summarizedTurns = 0, held = total) => ({
  summary: null,
  summarizedTurns,
  totalMessages: total,
  recent: msgs(total).slice(-held),
});

describe("buildMemoryView", () => {
  it("AC3: a summary is due at 24 messages and not at 22", () => {
    expect(buildMemoryView(state(24, 0, 12)).needsSummary).toBe(true);
    expect(buildMemoryView(state(22, 0, 12)).needsSummary).toBe(false);
  });

  it("a summary already covering twelve turns resets the count", () => {
    expect(buildMemoryView(state(30, 12, 12)).needsSummary).toBe(false);
    expect(buildMemoryView(state(48, 12, 12)).needsSummary).toBe(true);
  });

  it("history holds at most six turns, oldest first, with model roles", () => {
    const v = buildMemoryView(state(20, 0, 20));
    expect(v.history).toHaveLength(12);
    expect(v.history[0]).toEqual({ role: "user", content: "m8" });
    expect(v.history.at(-1)).toEqual({ role: "assistant", content: "m19" });
  });

  it("toSummarise excludes the last six turns", () => {
    const v = buildMemoryView(state(24, 0, 24));
    expect(v.toSummarise.map((m) => m.content)).toEqual(
      msgs(24)
        .slice(0, 12)
        .map((m) => m.content),
    );
    expect(v.toSummarise.some((m) => v.history.includes(m))).toBe(false);
  });

  it("toSummarise skips what an earlier summary already covers", () => {
    const v = buildMemoryView(state(30, 5, 30));
    expect(v.toSummarise.map((m) => m.content)).toEqual(
      msgs(30)
        .slice(10, 18)
        .map((m) => m.content),
    );
  });

  it("keeps the stored summary and handles an empty conversation", () => {
    const v = buildMemoryView({
      summary: "Asked about SIMs.",
      summarizedTurns: 0,
      totalMessages: 0,
      recent: [],
    });
    expect(v).toEqual({
      history: [],
      summary: "Asked about SIMs.",
      needsSummary: false,
      toSummarise: [],
    });
  });
});
