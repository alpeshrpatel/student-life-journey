import { describe, expect, it } from "vitest";
import { COUNTRY_LINKS, countryForDestination, linkFreshness } from "./official-links.js";

describe("official links", () => {
  it("finds the country from a city or country in the destination", () => {
    expect(countryForDestination("Phoenix, AZ")?.code).toBe("US");
    expect(countryForDestination("Berlin")?.code).toBe("DE");
    expect(countryForDestination("manchester, UK")?.code).toBe("GB");
    expect(countryForDestination("Reykjavik")).toBeNull();
    expect(countryForDestination("Berlin, Germany")?.code).toBe("DE");
  });

  it("lets the last part decide, so a city name shared by two countries is not guessed", () => {
    expect(countryForDestination("Birmingham, Alabama")?.code).toBe("US");
    expect(countryForDestination("London, Ontario")?.code).toBe("CA");
    expect(countryForDestination("Perth, Western Australia")?.code).toBe("AU");
    expect(countryForDestination("Perth, WA")).toBeNull();
    expect(countryForDestination("Birmingham, England")?.code).toBe("GB");
    expect(countryForDestination("Springfield, Nowhere")).toBeNull();
  });

  it("dates freshness: fresh to 180 days, stale to 365, then old; null is unchecked", () => {
    expect(linkFreshness("2026-12-05", "2026-12-05")).toBe("fresh");
    expect(linkFreshness("2026-06-08", "2026-12-05")).toBe("fresh");
    expect(linkFreshness("2026-05-01", "2026-12-05")).toBe("stale");
    expect(linkFreshness("2025-01-01", "2026-12-05")).toBe("old");
    expect(linkFreshness(null, "2026-12-05")).toBe("unchecked");
  });

  it("holds links only: https, no money and no processing times", () => {
    for (const country of COUNTRY_LINKS) {
      for (const link of country.links) {
        expect(link.url.startsWith("https://")).toBe(true);
        expect(link.label).not.toMatch(/[$€£]|fee|days|weeks/i);
      }
    }
  });
});
