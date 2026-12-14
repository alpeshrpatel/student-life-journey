import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const SIZES = [
  { name: "phone-320", width: 320, height: 640 },
  { name: "phone-360", width: 360, height: 800 },
  { name: "phone-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1280", width: 1280, height: 800 },
] as const;

const PAGES = [
  { path: "/", name: "home" },
  { path: "/how-it-works", name: "how-it-works" },
  { path: "/destinations", name: "destinations" },
  { path: "/destinations/united-states", name: "country-united-states" },
  { path: "/city-guides", name: "city-guides" },
  { path: "/city-guides/boston", name: "city-guide-boston" },
  { path: "/pricing", name: "pricing" },
  { path: "/resources", name: "resources" },
] as const;

for (const { path, name: pageName } of PAGES) {
  for (const size of SIZES) {
    test(`${pageName} at ${size.name}: no sideways scroll, large targets, no serious accessibility findings`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize(size);
      const problems: string[] = [];
      const hosts = new Set<string>();
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      page.on("request", (request) => hosts.add(new URL(request.url()).host));

      // Checked standing still, so every section is in its finished state. Motion is tested below.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      for (const link of await page.locator("a:not(.skip-link):visible").all()) {
        const box = await link.boundingBox();
        expect(box?.height, await link.innerText()).toBeGreaterThanOrEqual(44);
      }

      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual(
        [],
      );

      // The Content-Security-Policy blocks nothing the page needs, and nothing leaves this host.
      expect(problems).toEqual([]);
      expect([...hosts]).toEqual(["localhost:8788"]);

      await page.screenshot({
        path: testInfo.outputPath(`${pageName}-${size.name}.png`),
        fullPage: true,
      });
    });
  }
}

for (const slot of [
  { viewport: { width: 1280, height: 800 }, width: 1072, height: 432 },
  { viewport: { width: 390, height: 844 }, width: 350, height: 320 },
]) {
  test(`the animation stage is ${slot.width} × ${slot.height} at ${slot.viewport.width} px`, async ({
    page,
  }) => {
    await page.setViewportSize(slot.viewport);
    await page.goto("/how-it-works");
    const stage = page.locator('[data-slot="opening-animation"] > div');
    const box = await stage.boundingBox();
    expect(Math.round(box?.width ?? 0)).toBe(slot.width);
    expect(Math.round(box?.height ?? 0)).toBe(slot.height);
  });
}

for (const path of ["/", "/how-it-works", "/city-guides", "/city-guides/boston", "/pricing"]) {
  test(`with reduced motion nothing animates and nothing is hidden on ${path}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    const faded = await page.evaluate(
      () =>
        // The Home hero's decorative stage keeps the parts its still frame does not show hidden.
        [...document.querySelectorAll("main *")].filter(
          (el) => !el.closest('[aria-hidden="true"]') && getComputedStyle(el).opacity !== "1",
        ).length,
    );
    expect(faded).toBe(0);
  });
}

/** How far along each animation on the page is, from 0 to 1. */
function animationProgress(): { name: string; progress: number }[] {
  return document.getAnimations().map((animation) => {
    const effect = animation.effect as KeyframeEffect;
    const target = effect.target!;
    return {
      name: `${(animation as CSSAnimation).animationName} on ${target.className}${effect.pseudoElement ?? ""}`,
      progress: effect.getComputedTiming().progress ?? 0,
    };
  });
}

// A tall screen matters: the page runs out of scroll before the last elements travel far.
for (const size of [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
  { width: 1280, height: 1400 },
]) {
  test(`scrolling plays the page and finishes it at ${size.width} × ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto("/how-it-works");

    // At the top, some of the page has still to play.
    const atTop = await page.evaluate(animationProgress);
    expect(atTop.length).toBeGreaterThan(30);
    expect(atTop.filter((a) => a.progress < 1).length).toBeGreaterThan(10);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    // At the bottom, every animation has reached its end.
    await expect
      .poll(async () =>
        (await page.evaluate(animationProgress)).filter(
          // The opening animation (`l…` keyframes) and the site marks (`marquee`) loop on their own
          // clock; the opening animation has a Pause control, the marks stop under the pointer.
          (a) => a.progress < 0.999 && !/^(l\d+|marquee) /.test(a.name),
        ),
      )
      .toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

/** The colour of one screen pixel, as `r,g,b`. */
async function pixel(page: Page, x: number, y: number): Promise<string> {
  const shot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = document.createElement("canvas").getContext("2d")!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, 1, 1).data.slice(0, 3).join(",");
  }, shot.toString("base64"));
}

for (const motion of ["no-preference", "reduce"] as const) {
  test(`the route is teal all the way to the destination (motion: ${motion})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/how-it-works");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const action = (await page.locator("[data-destination]").boundingBox())!;
    const rail = (await page.locator("[data-route]").last().boundingBox())!;
    const x = Math.floor(rail.x + rail.width / 2);
    // Just above the marker (last scene), and in the scene before it.
    for (const above of [60, 160, 320]) {
      const y = Math.floor(action.y + action.height / 2 - above);
      await expect.poll(() => pixel(page, x, y), `${above} px above`).toBe("34,106,102");
    }
  });
}

test("a traveller rides the end of the route while scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/how-it-works");
  // Positions before the last scene, where the destination marker takes over.
  for (const y of [900, 1400, 1900]) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    // Exactly one traveller shows, on the line 85% of the way down the screen.
    await expect
      .poll(async () => {
        const visible = await page.evaluate(() =>
          [...document.querySelectorAll(".scene__tip")].flatMap((tip) => {
            const style = getComputedStyle(tip, "::after");
            return style.opacity === "1"
              ? [tip.getBoundingClientRect().top + parseFloat(style.top)]
              : [];
          }),
        );
        return visible.map((at) => Math.abs(at - 800 * 0.85) < 8);
      }, `scrolled to ${y}`)
      .toEqual([true]);
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  const shown = await page.evaluate(
    () =>
      [...document.querySelectorAll(".scene__tip")].filter(
        (tip) => getComputedStyle(tip, "::after").opacity !== "0",
      ).length,
  );
  expect(shown).toBe(0);
});

test("the header stays on screen while scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/how-it-works");
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect(page.getByRole("link", { name: "My plan", exact: true })).toBeInViewport();
});

test("the example countdown reads as one sentence", async ({ page }) => {
  await page.goto("/how-it-works");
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

for (const path of ["/how-it-works", "/city-guides/toronto"]) {
  test(`the city photos and site marks run slowly, stop under the pointer, and stand still with reduced motion on ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.locator(".marquee").scrollIntoViewIfNeeded();
    await page.mouse.move(1, 1);
    const states = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".explore__cities, .marquee__track")].flatMap((el) =>
          el.getAnimations().map((a) => a.playState),
        ),
      );
    await expect.poll(states).toEqual(["running", "running", "running"]);
    await expect(page.locator(".explore").getByRole("checkbox")).toHaveCount(0);
    await page.locator(".marquee").hover();
    await expect.poll(states).toEqual(["running", "paused", "paused"]);
    await page.locator(".explore__strip").hover();
    await expect.poll(states).toEqual(["paused", "running", "running"]);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(states).toEqual([]);
    // Standing still, every photo and mark shows once.
    await expect(page.locator(".explore__cities li:visible")).toHaveCount(11);
    await expect(page.locator(".marquee__track li:visible")).toHaveCount(26);
  });
}
