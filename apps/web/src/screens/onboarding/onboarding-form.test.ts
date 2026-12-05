import { describe, expect, it } from "vitest";
import { linkPrefill } from "./onboarding-form.js";
describe("linkPrefill", () => {
  it("fills destination and origin from plain place names", () => {
    expect(linkPrefill("?to=Phoenix&from=Pune")).toEqual({
      destination: "Phoenix",
      origin: "Pune",
    });
    expect(linkPrefill("?to=S%C3%A3o%20Paulo")).toEqual({ destination: "São Paulo" });
  });

  it("ignores empty, long or script-like values", () => {
    expect(linkPrefill("")).toEqual({});
    expect(linkPrefill("?to=%3Cscript%3E&from=a")).toEqual({});
    expect(linkPrefill(`?to=${"x".repeat(121)}`)).toEqual({});
  });
});
