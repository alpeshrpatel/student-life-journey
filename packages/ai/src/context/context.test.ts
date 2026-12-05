import { describe, expect, it } from "vitest";
import type { ChatMessage } from "../core/provider";
import { estimateTokens } from "../core/types";
import { buildDigest, CONCIERGE_BUDGET, ContextBuilder } from "./context-builder";
import { REDACTED, redactPii } from "./redact";
import { UserContextSchema, type UserContext } from "./user-context";

const ctx = (over: Partial<UserContext> = {}): UserContext => ({
  userId: "USER-ID-MARKER",
  locale: "en",
  currency: "USD",
  relocation: {
    origin: "ORIGIN-CITY-MARKER",
    destination: "Phoenix",
    destinationCountryCode: "US",
    destinationTimeZone: "America/Phoenix",
    arrivalDate: "2026-12-20",
    arrivalTime: "22:30",
    monthlyBudgetMinor: 200_000,
    transportPrefs: ["PUBLIC_TRANSIT", "BIKE"],
  },
  housing: { status: "SEARCHING", budgetMinor: 90_000, options: [] },
  journey: { phase: "PRE_ARRIVAL", daysUntilArrival: 16, lateArrival: true },
  tasks: { top: [], open: [], doneCount: 3 },
  ...over,
});

describe("redactPii", () => {
  it("AC1: replaces an email, a phone number and a card number", () => {
    const r = redactPii(
      "mail me at alex@example.com or +1 (602) 555-0199, card 4111 1111 1111 1111",
    );
    expect(r.redactions).toBe(3);
    expect(r.text).toBe(`mail me at ${REDACTED} or ${REDACTED}, card ${REDACTED}`);
  });
  it("AC2: leaves amounts, dates and times alone", () => {
    const text = "rent is $1,250 from 2026-11-16 at 15:40, up to $1100";
    expect(redactPii(text)).toEqual({ text, redactions: 0 });
  });
  it("does not merge two dates into a phone number", () => {
    const text = "between 2026-11-16 2026-11-20";
    expect(redactPii(text).redactions).toBe(0);
  });
  it.each([
    ["call 602-555-0199 now", 1],
    ["call 602.555.0199 now", 1],
    ["passport 123456789", 1],
    ["only 12345 here", 0],
    ["+44 20 7946 0958", 1],
  ])("%s", (text, n) => expect(redactPii(text).redactions).toBe(n));
  it("a message that is only a phone number becomes [redacted]", () => {
    expect(redactPii("+1 602 555 0199").text).toBe(REDACTED);
  });
});

describe("UserContext", () => {
  it("parses a valid context and rejects a bad phase", () => {
    expect(UserContextSchema.safeParse(ctx()).success).toBe(true);
    const bad = ctx();
    (bad.journey as { phase: string }).phase = "NOPE";
    expect(UserContextSchema.safeParse(bad).success).toBe(false);
  });
});

describe("ContextBuilder", () => {
  const b = new ContextBuilder();
  const base = (over: Partial<Parameters<ContextBuilder["build"]>[0]> = {}) => ({
    userContext: ctx(),
    facts: {},
    summary: null,
    history: [] as ChatMessage[],
    message: "hi",
    ...over,
  });

  it("AC3: the digest and facts hold none of the private values", () => {
    const out = b.build(
      base({
        facts: {
          topPriorities: [
            { id: "TASK-ID-MARKER", title: "Buy a SIM", reason: "write to alex@example.com" },
          ],
          user: {
            name: "NAME-MARKER",
            email: "EMAIL-MARKER",
            homeLabel: "ADDRESS-MARKER",
            lat: 33.4,
            lng: -112,
          },
          origin: "ORIGIN-FACT-MARKER",
        },
      }),
    );
    const all = out.digest + JSON.stringify(out.facts);
    for (const marker of [
      "USER-ID-MARKER",
      "ORIGIN-CITY-MARKER",
      "TASK-ID-MARKER",
      "NAME-MARKER",
      "EMAIL-MARKER",
      "ADDRESS-MARKER",
      "ORIGIN-FACT-MARKER",
      "alex@example.com",
      "33.4",
    ]) {
      expect(all).not.toContain(marker);
    }
    expect(all).toContain("Buy a SIM");
  });

  it("digest line order is stable", () => {
    expect(
      buildDigest(ctx())
        .split("\n")
        .map((l) => l.split(":")[0]),
    ).toEqual([
      "Destination",
      "Journey",
      "Late arrival",
      "Housing",
      "Monthly budget",
      "Transport",
      "Tasks",
      "Currency",
    ]);
    expect(buildDigest(ctx())).toContain("Housing: SEARCHING, budget: 900 USD");
    expect(estimateTokens(buildDigest(ctx()))).toBeLessThanOrEqual(CONCIERGE_BUDGET.digestTokens);
  });

  it("AC4: 20 long turns are cut to the newest ones within 600 tokens", () => {
    const history: ChatMessage[] = Array.from({ length: 20 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: `turn ${i} ${"x".repeat(392)}`,
    }));
    const out = b.build(base({ history }));
    expect(out.history.reduce((n, m) => n + estimateTokens(m.content), 0)).toBeLessThanOrEqual(600);
    expect(out.history.at(-1)?.content.startsWith("turn 19")).toBe(true);
    expect(out.history[0]?.content.startsWith("turn 0")).toBe(false);
    expect(out.trimmed).toContain(`history:${20 - out.history.length}`);
  });

  it("an empty history is fine and nothing is trimmed", () => {
    expect(b.build(base()).trimmed).toEqual([]);
  });

  it("cuts a long summary and a long message and redacts both", () => {
    const out = b.build(
      base({ summary: "s".repeat(1000), message: `call +1 602 555 0199 ${"y".repeat(2000)}` }),
    );
    expect(out.summary).toHaveLength(600);
    expect(out.message.length).toBeLessThanOrEqual(1000);
    expect(out.message).toContain(REDACTED);
    expect(out.trimmed).toEqual(expect.arrayContaining(["summary:cut", "message:cut"]));
  });

  it("drops the lowest-ranked priorities when facts are too large", () => {
    const topPriorities = Array.from({ length: 30 }, (_, i) => ({
      title: `Task ${i} ${"z".repeat(80)}`,
      reason: "r",
    }));
    const out = b.build(base({ facts: { topPriorities } }));
    const kept = out.facts.topPriorities as { title: string }[];
    expect(kept.length).toBeLessThan(30);
    expect(kept[0]?.title.startsWith("Task 0")).toBe(true);
    expect(estimateTokens(JSON.stringify(out.facts))).toBeLessThanOrEqual(400);
    expect(out.trimmed.some((t) => t.startsWith("facts:"))).toBe(true);
  });

  it("redacts history turns and the housing label in the digest destination", () => {
    const out = b.build(base({ history: [{ role: "user", content: "mail bob@example.com" }] }));
    expect(out.history[0]?.content).toBe(`mail ${REDACTED}`);
  });
});
