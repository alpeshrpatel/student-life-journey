import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("site url", () => {
  it("defaults to the workers.dev landing page", async () => {
    vi.stubEnv("VITE_SITE_URL", "");
    const { SITE_URL } = await import("./site-url.js");
    expect(SITE_URL).toBe("https://slj-site.landed.workers.dev");
  });

  it("VITE_SITE_URL overrides it and loses a trailing slash", async () => {
    vi.stubEnv("VITE_SITE_URL", "https://landed.example/");
    const { SITE_URL } = await import("./site-url.js");
    expect(SITE_URL).toBe("https://landed.example");
  });

  it("goToLandingPage assigns the location (another origin)", async () => {
    vi.stubEnv("VITE_SITE_URL", "https://landed.example");
    const assign = vi.fn();
    vi.stubGlobal("location", { assign });
    const { goToLandingPage } = await import("./site-url.js");
    goToLandingPage();
    expect(assign).toHaveBeenCalledWith("https://landed.example");
    vi.unstubAllGlobals();
  });
});
