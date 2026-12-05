import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AiError, estimateTokens } from "../index";

describe("ai core", () => {
  it("AiError carries its kind and provider", () => {
    const e = new AiError("TIMEOUT", "slow", "p1");
    expect(e).toBeInstanceOf(Error);
    expect(e).toBeInstanceOf(AiError);
    expect(e.kind).toBe("TIMEOUT");
    expect(e.providerId).toBe("p1");
    expect(e.name).toBe("AiError");
  });
  it("estimateTokens is ceil(length/4)", () => {
    expect(estimateTokens("abcdefgh")).toBe(2);
    expect(estimateTokens("abcde")).toBe(2);
    expect(estimateTokens("")).toBe(0);
  });
  it("package.json has no vendor SDK", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    ) as {
      dependencies: Record<string, string>;
    };
    expect(Object.keys(pkg.dependencies).sort()).toEqual(["@slj/contracts", "@slj/domain", "zod"]);
  });
});
