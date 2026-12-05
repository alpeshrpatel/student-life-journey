import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { UserContext } from "../context/user-context";
import { ToolRegistry, toFacts } from "./tool-registry";
import type { Tool, ToolContext } from "./tool";
import type { ToolPorts } from "./ports";

let t = 1000;
const ctx: ToolContext = {
  userId: "u",
  userContext: {} as UserContext,
  ports: {} as ToolPorts,
  clock: { now: () => (t += 7) },
};
const echo: Tool<{ text: string }, { said: string }> = {
  name: "echo",
  description: "Echoes",
  input: z.object({ text: z.string() }),
  output: z.object({ said: z.string() }),
  execute: (i) => Promise.resolve({ said: i.text }),
};
const boom: Tool<unknown, unknown> = {
  name: "boom",
  description: "Throws",
  input: z.unknown(),
  output: z.unknown(),
  execute: () => Promise.reject(new Error("x".repeat(500))),
};
const liar: Tool<unknown, { n: number }> = {
  name: "liar",
  description: "Returns the wrong shape",
  input: z.unknown(),
  output: z.object({ n: z.number() }),
  execute: () => Promise.resolve({ n: "nope" } as unknown as { n: number }),
};
const registry = () => {
  const r = new ToolRegistry();
  r.register(echo);
  r.register(boom);
  r.register(liar);
  return r;
};

describe("ToolRegistry", () => {
  it("AC1: valid input returns ok, the output and a duration", async () => {
    const r = await registry().execute({ name: "echo", input: { text: "hi" } }, ctx);
    expect(r).toMatchObject({ name: "echo", ok: true, output: { said: "hi" } });
    expect(r.durationMs).toBeGreaterThan(0);
  });

  it("AC2: unknown tool, bad input and a throwing tool never reject", async () => {
    const reg = registry();
    expect(await reg.execute({ name: "nope", input: {} }, ctx)).toMatchObject({
      ok: false,
      error: "unknown_tool",
    });
    expect(await reg.execute({ name: "echo", input: { text: 5 } }, ctx)).toMatchObject({
      ok: false,
      error: "invalid_input",
    });
    const thrown = await reg.execute({ name: "boom", input: null }, ctx);
    expect(thrown.ok).toBe(false);
    expect(thrown.error?.startsWith("tool_error")).toBe(true);
    expect(thrown.error?.length).toBeLessThanOrEqual(200);
  });

  it("AC3: output that fails its schema is invalid_output and carries no data", async () => {
    const r = await registry().execute({ name: "liar", input: null }, ctx);
    expect(r).toMatchObject({ ok: false, error: "invalid_output" });
    expect(r.output).toBeUndefined();
  });

  it("AC4: toFacts keys successes by name and lists failures under unavailable", () => {
    const facts = toFacts([
      { name: "getJourneyStatus", ok: true, output: { days: 3 }, durationMs: 1 },
      { name: "searchEssentialPlaces", ok: false, error: "tool_error", durationMs: 1 },
    ]);
    expect(facts).toEqual({
      getJourneyStatus: { days: 3 },
      unavailable: ["searchEssentialPlaces"],
    });
    expect(toFacts([])).toEqual({});
  });

  it("duplicate registration throws; has and list work", () => {
    const reg = registry();
    expect(() => reg.register(echo)).toThrow(/already registered/);
    expect(reg.has("echo")).toBe(true);
    expect(reg.has("zzz")).toBe(false);
    expect(reg.list().map((x) => x.name)).toEqual(["echo", "boom", "liar"]);
  });

  it("executeAll keeps call order even when a call fails", async () => {
    const out = await registry().executeAll(
      [
        { name: "echo", input: { text: "a" } },
        { name: "boom", input: null },
        { name: "echo", input: { text: "b" } },
      ],
      ctx,
    );
    expect(out.map((r) => [r.name, r.ok])).toEqual([
      ["echo", true],
      ["boom", false],
      ["echo", true],
    ]);
  });
});
