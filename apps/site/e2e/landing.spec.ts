import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const SIZES = [
  { name: "phone-360", width: 360, height: 800 },
  { name: "phone-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1280", width: 1280, height: 800 },
] as const;

for (const size of SIZES) {
  test(`${size.name}: no sideways scroll, large targets, no serious accessibility findings`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(size);
    const problems: string[] = [];
    const hosts = new Set<string>();
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("request", (request) => hosts.add(new URL(request.url()).host));

    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    for (const link of await page.locator("a:not(.skip-link)").all()) {
      const box = await link.boundingBox();
      expect(box?.height, await link.innerText()).toBeGreaterThanOrEqual(44);
    }

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);

    // The Content-Security-Policy blocks nothing the page needs, and nothing leaves this host.
    expect(problems).toEqual([]);
    expect([...hosts]).toEqual(["localhost:8788"]);

    await page.screenshot({ path: testInfo.outputPath(`${size.name}.png`), fullPage: true });
  });
}

for (const slot of [
  { viewport: { width: 1280, height: 800 }, width: 1072, height: 432 },
  { viewport: { width: 390, height: 844 }, width: 350, height: 320 },
]) {
  test(`the animation stage is ${slot.width} × ${slot.height} at ${slot.viewport.width} px`, async ({
    page,
  }) => {
    await page.setViewportSize(slot.viewport);
    await page.goto("/");
    const stage = page.locator('[data-slot="opening-animation"] > div');
    const box = await stage.boundingBox();
    expect(Math.round(box?.width ?? 0)).toBe(slot.width);
    expect(Math.round(box?.height ?? 0)).toBe(slot.height);
  });
}

test("the example countdown reads as one sentence", async ({ page }) => {
  await page.goto("/");
  // `textContent`, not layout: the build strips line breaks between elements, and spaces with them.
  expect(await page.locator("figure p").first().textContent()).toMatch(
    /21 days until you land in Phoenix/,
  );
});

test("security headers are sent and unknown paths show the 404 page", async ({ page }) => {
  const home = await page.goto("/");
  expect(home?.headers()["content-security-policy"]).toContain("default-src 'self'");
  expect(home?.headers()["x-content-type-options"]).toBe("nosniff");

  const missing = await page.goto("/no-such-page");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We can't find that page.");
});
