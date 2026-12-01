import { describe, expect, it } from "vitest";
import { currencyDigits, minorToInputText, parseMoneyInput } from "./money-input.js";

describe("parseMoneyInput", () => {
  it.each([
    ["1,100", 110000],
    ["1100", 110000],
    ["1100.50", 110050],
    ["1100.5", 110050],
    [" 90 ", 9000],
    ["0", 0],
    ["12,345,678.90", 1234567890],
    [".5", 50],
  ])("USD en: %s → %s", (text, minor) => {
    expect(parseMoneyInput(text, "USD", "en")).toBe(minor);
  });

  it.each([
    ["1.100,50", 110050],
    ["1100,5", 110050],
    ["1.100", 110000],
    ["1100.50", 110050],
  ])("EUR de: %s → %s", (text, minor) => {
    expect(parseMoneyInput(text, "EUR", "de")).toBe(minor);
  });

  it.each([
    ["1100", 1100],
    ["1,100", 1100],
  ])("JPY en: %s → %s", (text, minor) => {
    expect(parseMoneyInput(text, "JPY", "en")).toBe(minor);
  });

  it.each(["", "   ", "abc", "-5", "1,10,0", "1.2.3", "12a", "1100.505"])(
    "USD en rejects %j",
    (text) => {
      expect(parseMoneyInput(text, "USD", "en")).toBeNull();
    },
  );

  it("JPY has no decimals", () => {
    expect(parseMoneyInput("1100.5", "JPY", "en")).toBeNull();
  });

  it("round trip", () => {
    for (const [minor, currency] of [
      [110000, "USD"],
      [110050, "USD"],
      [1100, "JPY"],
      [1235, "KWD"],
      [5, "USD"],
    ] as const) {
      expect(parseMoneyInput(minorToInputText(minor, currency), currency, "en")).toBe(minor);
    }
    expect(minorToInputText(110000, "USD")).toBe("1100");
    expect(minorToInputText(110050, "USD")).toBe("1100.50");
    expect(currencyDigits("KWD")).toBe(3);
  });
});
