import { describe, expect, it } from "vitest";
import { GUIDE_COUNTRIES, countryOf, guideCountryOf, moveScope } from "./countries.js";
import { HOUSING_SITES, STUDENT_HOUSING_SITES } from "./housing-sites.js";
import { RULE_CHANGES, ruleChangesFor } from "./rule-changes.js";
import { VISA_GUIDES, visaPurposeFor } from "./visa-guide.js";

describe("countries", () => {
  it("reads a country from a city, a state or a country name", () => {
    expect(countryOf("Boston, United States")).toBe("US");
    expect(countryOf("Austin, TX")).toBe("US");
    expect(countryOf("India")).toBe("IN");
    expect(countryOf("Pune, India")).toBe("IN");
    expect(countryOf("Dublin")).toBe("IE");
    expect(countryOf("Lagos")).toBe("NG");
    expect(countryOf("Atlantis")).toBeNull();
    expect(guideCountryOf("Amsterdam, Netherlands")).toBe("NL");
    expect(guideCountryOf("Lagos")).toBeNull();
  });

  it("tells a domestic move from an international one", () => {
    expect(moveScope("India", "Boston, United States")).toBe("INTERNATIONAL");
    expect(moveScope("Austin, TX", "Boston, MA")).toBe("DOMESTIC");
    expect(moveScope("United States", "Seattle, WA")).toBe("UNKNOWN"); // WA is two places
    expect(moveScope("Mumbai", "Bengaluru, India")).toBe("DOMESTIC");
    expect(moveScope("Atlantis", "Boston, United States")).toBe("UNKNOWN");
    expect(moveScope("Springfield, Ohio", "Columbus, Ohio")).toBe("DOMESTIC");
  });
});

describe("move guides", () => {
  it("covers every guide country with a checker, routes and rental sites", () => {
    for (const code of GUIDE_COUNTRIES) {
      const visa = VISA_GUIDES.find((g) => g.code === code);
      expect(visa, code).toBeDefined();
      expect(visa?.routes.length, code).toBeGreaterThan(0);
      expect(HOUSING_SITES.find((h) => h.code === code)?.sites.length, code).toBeGreaterThan(1);
    }
  });

  it("links only to https pages and keeps the visa copy free of fees and waits", () => {
    const links = [
      ...VISA_GUIDES.flatMap((g) => [
        g.checker,
        g.news,
        ...g.afterArrival,
        ...g.routes.map((r) => r.link),
      ]),
      ...RULE_CHANGES.flatMap((r) => [r.source, ...(r.alsoSee === undefined ? [] : [r.alsoSee])]),
    ];
    for (const link of links) expect(link.url, link.label).toMatch(/^https:\/\//);
    for (const site of [...HOUSING_SITES.flatMap((h) => h.sites), ...STUDENT_HOUSING_SITES]) {
      expect(site.url).toMatch(/^https:\/\//);
    }
    for (const route of VISA_GUIDES.flatMap((g) => g.routes)) {
      expect(route.what, route.id).not.toMatch(/[$€£]|\bfee|\bdays\b|\bweeks\b|you qualify/i);
    }
  });

  it("dates every rule change, cites a source and orders upcoming first", () => {
    const ids = RULE_CHANGES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const rule of RULE_CHANGES) {
      expect(rule.effective, rule.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(rule.source.checkedAt, rule.id).not.toBeNull();
      expect(rule.summary.length, rule.id).toBeLessThanOrEqual(260);
    }
    const gb = ruleChangesFor("GB");
    expect(gb[0]?.status).toBe("UPCOMING");
    expect(ruleChangesFor("TR")).toEqual([]);
  });

  it("maps start-flow purposes to visa route groups", () => {
    expect(visaPurposeFor("STUDY")).toBe("STUDY");
    expect(visaPurposeFor("FRESH_START")).toBeNull();
    expect(visaPurposeFor(null)).toBeNull();
  });
});
