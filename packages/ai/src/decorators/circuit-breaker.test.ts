import { describe, expect, it } from "vitest";
import { AiError } from "../core/errors";
import type { AiErrorKind } from "../core/errors";
import type { TextRequest } from "../core/provider";
import { FakeProvider, type FakeStep } from "../providers/fake-provider";
import { BreakerRegistry, withCircuitBreaker } from "./circuit-breaker";

const req: TextRequest = {
  task: "CONCIERGE_REPLY",
  messages: [{ role: "user", content: "hi" }],
  facts: {},
  maxOutputTokens: 10,
  promptId: "t",
  promptVersion: 1,
};
const errs = (kind: AiErrorKind, n: number): FakeStep[] =>
  Array.from({ length: n }, () => ({ error: new AiError(kind, "x") }));
function setup(steps: FakeStep[], id = "fake") {
  const registry = new BreakerRegistry();
  const clock = { t: 1000 };
  const fake = new FakeProvider({ id, steps });
  const p = withCircuitBreaker(fake, { registry, now: () => clock.t });
  return { registry, clock, fake, p };
}
const swallow = (p: Promise<unknown>) => p.catch(() => undefined);

describe("withCircuitBreaker", () => {
  it("AC1: five UPSTREAM failures open the circuit; the sixth call skips the provider", async () => {
    const { p, fake } = setup(errs("UPSTREAM", 5));
    for (let i = 0; i < 5; i++) await swallow(p.generateText(req));
    await expect(p.generateText(req)).rejects.toMatchObject({
      kind: "CIRCUIT_OPEN",
      providerId: "fake",
    });
    expect(fake.calls).toHaveLength(5);
  });

  it("AC2: after 60 s one trial passes and success closes the circuit", async () => {
    const { p, fake, clock, registry } = setup([...errs("TIMEOUT", 5), { text: "back" }]);
    for (let i = 0; i < 5; i++) await swallow(p.generateText(req));
    clock.t += 60_000;
    expect((await p.generateText(req)).text).toBe("back");
    expect(fake.calls).toHaveLength(6);
    expect(registry.get("fake")).toEqual({ failures: 0, openUntil: 0 });
  });

  it("AC3: four failures then a success reset the counter", async () => {
    const { p, registry } = setup([...errs("RATE_LIMITED", 4), { text: "ok" }]);
    for (let i = 0; i < 4; i++) await swallow(p.generateText(req));
    await p.generateText(req);
    expect(registry.get("fake").failures).toBe(0);
  });

  it("AC4: INVALID_OUTPUT and ABORTED never open the circuit", async () => {
    const { p, fake } = setup([
      ...errs("INVALID_OUTPUT", 5),
      ...errs("ABORTED", 5),
      { text: "still closed" },
    ]);
    for (let i = 0; i < 10; i++) await swallow(p.generateText(req));
    expect((await p.generateText(req)).text).toBe("still closed");
    expect(fake.calls).toHaveLength(11);
  });

  it("AC5: one provider opening does not affect another in the same registry", async () => {
    const registry = new BreakerRegistry();
    const now = () => 0;
    const a = new FakeProvider({ id: "a", steps: errs("UPSTREAM", 5) });
    const b = new FakeProvider({ id: "b", steps: [{ text: "fine" }] });
    const pa = withCircuitBreaker(a, { registry, now });
    const pb = withCircuitBreaker(b, { registry, now });
    for (let i = 0; i < 5; i++) await swallow(pa.generateText(req));
    await expect(pa.generateText(req)).rejects.toMatchObject({ kind: "CIRCUIT_OPEN" });
    expect((await pb.generateText(req)).text).toBe("fine");
  });

  it("a half-open failure re-opens for another full period", async () => {
    const { p, clock, fake } = setup(errs("UPSTREAM", 6));
    for (let i = 0; i < 5; i++) await swallow(p.generateText(req));
    clock.t += 60_000;
    await swallow(p.generateText(req)); // trial fails
    await expect(p.generateText(req)).rejects.toMatchObject({ kind: "CIRCUIT_OPEN" });
    expect(fake.calls).toHaveLength(6);
    clock.t += 59_999;
    await expect(p.generateText(req)).rejects.toMatchObject({ kind: "CIRCUIT_OPEN" });
  });

  it("threshold 1 opens on the first failure", async () => {
    const registry = new BreakerRegistry();
    const fake = new FakeProvider({ steps: errs("UPSTREAM", 1) });
    const p = withCircuitBreaker(fake, { registry, now: () => 0, threshold: 1 });
    await swallow(p.generateText(req));
    await expect(p.generateText(req)).rejects.toMatchObject({ kind: "CIRCUIT_OPEN" });
  });

  it("streams count once on failure and a finished stream is a success", async () => {
    const { p, registry } = setup([{ error: new AiError("UPSTREAM", "x") }, { text: "fine" }]);
    await expect(
      (async () => {
        for await (const _ of p.streamText(req)) void _;
      })(),
    ).rejects.toMatchObject({ kind: "UPSTREAM" });
    expect(registry.get("fake").failures).toBe(1);
    for await (const _ of p.streamText(req)) void _;
    expect(registry.get("fake").failures).toBe(0);
  });
});
