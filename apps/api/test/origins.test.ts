import { describe, expect, it } from "vitest";
import { isAllowedOrigin, previewTrustedOrigins } from "../src/config/origins.js";

const PROD = "https://slj-production.landed.workers.dev";

describe("pull request preview origins", () => {
  it("accepts the app and its own previews only", () => {
    expect(isAllowedOrigin(PROD, PROD)).toBe(true);
    expect(isAllowedOrigin("https://pr-40-slj-production.landed.workers.dev", PROD)).toBe(true);
    for (const origin of [
      undefined,
      "null",
      "https://evil.example",
      "https://pr-40-slj-production.landed.workers.dev.evil.example",
      "https://pr-x-slj-production.landed.workers.dev",
      "https://pr-40-other.landed.workers.dev",
      "http://pr-40-slj-production.landed.workers.dev",
      "https://evilpr-40-slj-production.landed.workers.dev",
    ]) {
      expect(isAllowedOrigin(origin, PROD), String(origin)).toBe(false);
    }
  });

  it("trusts no previews when the app is not on workers.dev", () => {
    expect(isAllowedOrigin("https://pr-1-landed.app", "https://landed.app")).toBe(false);
    expect(previewTrustedOrigins("https://landed.app")).toEqual([]);
    expect(previewTrustedOrigins("http://localhost:5173")).toEqual([]);
    expect(previewTrustedOrigins(PROD)).toEqual(["https://pr-*-slj-production.landed.workers.dev"]);
  });
});
