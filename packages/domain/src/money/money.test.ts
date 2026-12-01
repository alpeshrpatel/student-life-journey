import { describe, expect, it } from "vitest";

import {
  addMoney,
  minorUnitDigits,
  money,
  percentOf,
  scaleMinor,
  sumMinor,
  toMajor,
  toMinor,
} from "./money.js";

describe("money", () => {
  it("converts major to minor for 0-, 2- and 3-digit currencies", () => {
    expect(toMinor(19.99, "USD")).toBe(1999);
    expect(toMinor(1250, "JPY")).toBe(1250);
    expect(toMinor(1.2345, "KWD")).toBe(1235);
    expect(minorUnitDigits("JPY")).toBe(0);
    expect(minorUnitDigits("KWD")).toBe(3);
    expect(minorUnitDigits("EUR")).toBe(2);
    expect(toMajor(1999, "USD")).toBe(19.99);
    expect(toMajor(1250, "JPY")).toBe(1250);
  });

  it("avoids floating point drift", () => {
    expect(toMinor(0.1 + 0.2, "USD")).toBe(30);
    expect(() => toMinor(Number.NaN, "USD")).toThrow(RangeError);
    expect(() => toMinor(Number.POSITIVE_INFINITY, "USD")).toThrow(RangeError);
  });

  it("adds same-currency amounts", () => {
    expect(addMoney(money(150, "USD"), money(-50, "USD"))).toEqual({
      amountMinor: 100,
      currency: "USD",
    });
    expect(sumMinor([1, 2, 3])).toBe(6);
    expect(() => sumMinor([1, 0.5])).toThrow(RangeError);
  });

  it("rejects mixed currencies", () => {
    expect(() => addMoney(money(1, "USD"), money(1, "EUR"))).toThrow(RangeError);
  });

  it("rejects non-integers and bad currency codes", () => {
    expect(() => money(1.5, "USD")).toThrow(RangeError);
    expect(() => money(1, "usd")).toThrow(RangeError);
    expect(() => money(1, "US")).toThrow(RangeError);
  });

  it("percentOf rounds and guards zero", () => {
    expect(percentOf(137500, 125000)).toBe(110);
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(1, 0)).toBeNull();
    expect(percentOf(1, -5)).toBeNull();
  });

  it("scaleMinor rounds half up", () => {
    expect(scaleMinor(125000, 110, 100)).toBe(137500);
    expect(scaleMinor(5, 1, 2)).toBe(3);
    expect(() => scaleMinor(5, 1.5, 2)).toThrow(RangeError);
  });
});
