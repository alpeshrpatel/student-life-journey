import { describe, expect, it } from "vitest";
import { moveInMoney, MOVE_IN_MONEY_LINES, type MoveInMoneyInput } from "./move-in-money.js";

const zero = Object.fromEntries(
  MOVE_IN_MONEY_LINES.map((k) => [k, 0]),
) as MoveInMoneyInput["lines"];
const base: MoveInMoneyInput = {
  housingMinor: 200_000,
  lines: { ...zero, flights: 80_000, firstWeekFood: 20_000 },
  bufferPct: 10,
  availableMinor: null,
};

describe("moveInMoney", () => {
  it("adds housing, lines and a percentage buffer", () => {
    const result = moveInMoney(base);
    expect(result.subtotalMinor).toBe(300_000);
    expect(result.bufferMinor).toBe(30_000);
    expect(result.totalMinor).toBe(330_000);
    expect(result.verdict).toBe("UNKNOWN");
    expect(result.shortByMinor).toBeNull();
  });

  it("rates what you have set aside: comfortable, tight (within 10%) or short", () => {
    expect(moveInMoney({ ...base, availableMinor: 330_000 }).verdict).toBe("COMFORTABLE");
    expect(moveInMoney({ ...base, availableMinor: 300_000 }).verdict).toBe("TIGHT");
    const short = moveInMoney({ ...base, availableMinor: 200_000 });
    expect(short.verdict).toBe("SHORT");
    expect(short.shortByMinor).toBe(130_000);
  });

  it("works with nothing entered and ignores a negative buffer", () => {
    const empty = moveInMoney({ ...base, housingMinor: 0, lines: zero, bufferPct: -5 });
    expect(empty.totalMinor).toBe(0);
  });
});
