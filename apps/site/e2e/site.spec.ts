import { expect, test, type Page } from "@playwright/test";

/** A spot on a continent's land with no pin on top of it, in page coordinates. */
async function landPoint(page: Page, continent: string) {
  await page.locator(".dest__map").scrollIntoViewIfNeeded();
  return page.evaluate((id) => {
    const land = `.land[data-continent="${id}"]`;
    const box = document.querySelector(`${land} .land__dots`)!.getBoundingClientRect();
    for (let fy = 0.3; fy < 0.9; fy += 0.05) {
      for (let fx = 0.2; fx < 0.9; fx += 0.05) {
        const x = box.left + box.width * fx;
        const y = box.top + box.height * fy;
        if (document.elementFromPoint(x, y)?.closest(land)) return { x, y };
      }
    }
    throw new Error(`no free land on ${id}`);
  }, continent);
}

test("choosing a continent zooms the map and lists only that continent", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/destinations");
  const world = page.locator(".world-map__world");
  const before = await world.evaluate((el) => getComputedStyle(el).transform);

  await page.getByText("Europe", { exact: true }).first().click();
  await expect(page.getByRole("radio", { name: "Europe" })).toBeChecked();
  await expect.poll(() => world.evaluate((el) => getComputedStyle(el).transform)).not.toBe(before);
  await expect(page.locator(".dest__continent:visible")).toHaveCount(1);
  await expect(page.locator("#europe")).toBeVisible();
  await expect(page.locator("#asia")).toBeHidden();

  await page.getByText("Whole world", { exact: true }).click();
  await expect(page.locator(".dest__continent:visible")).toHaveCount(6);
});

test("the continent switch works from the keyboard", async ({ page }) => {
  await page.goto("/destinations");
  await page.getByRole("radio", { name: "Whole world" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "North America" })).toBeChecked();
  await expect(page.locator(".dest__continent:visible")).toHaveCount(1);
});

test("clicking a continent zooms the map to it; pointing at it alone does not", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/destinations");
  const dest = page.locator("#dest");
  await expect(dest).toHaveAttribute("data-view", "world");
  const at = await landPoint(page, "africa");
  await page.mouse.move(at.x, at.y, { steps: 5 });
  await page.waitForTimeout(500);
  await expect(dest).toHaveAttribute("data-view", "world");
  await page.mouse.click(at.x, at.y);
  await expect(dest).toHaveAttribute("data-view", "africa");
  await expect(page.getByRole("radio", { name: "Africa" })).toBeChecked();
  await expect(page.locator('.map-badge[data-continent="africa"]')).toBeVisible();
  await expect(page.locator(".dest__continent:visible")).toHaveCount(1);
  await page.locator('.map-badge[data-continent="africa"] .map-badge__back').click();
  await expect(dest).toHaveAttribute("data-view", "world");
});

test("pointing at a city shows its photo card, and clicking it opens the guide", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/destinations");
  await page.getByRole("radio", { name: "Europe" }).check({ force: true });
  await expect(page.locator("#dest")).toHaveAttribute("data-view", "europe");
  await page.waitForTimeout(800);
  const pin = await page.locator('.pin[data-place="london"] .pin__dot').boundingBox();
  const at = { x: pin!.x + pin!.width / 2, y: pin!.y + pin!.height / 2 };
  await page.mouse.move(at.x - 30, at.y + 30);
  await page.mouse.move(at.x, at.y, { steps: 5 });
  const card = page.locator(".map-card");
  await expect(card).toBeVisible();
  await expect(card).toContainText("London");
  await expect(card).toContainText("Open the city guide");
  await expect(card).toContainText("Photo:");
  await expect(card.locator("img.map-card__photo")).toHaveAttribute(
    "src",
    /\/cities\/london\.webp$/,
  );
  await page.mouse.click(at.x, at.y);
  await expect(page).toHaveURL(/\/city-guides\/london\/?$/);
});

test("a city without a guide opens its place on its country page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/destinations");
  await page.getByRole("radio", { name: "Europe" }).check({ force: true });
  await expect(page.locator("#dest")).toHaveAttribute("data-view", "europe");
  await page.waitForTimeout(800);
  const pin = await page.locator('.pin[data-place="munich"] .pin__dot').boundingBox();
  const at = { x: pin!.x + pin!.width / 2, y: pin!.y + pin!.height / 2 };
  await page.mouse.move(at.x - 30, at.y + 30);
  await page.mouse.move(at.x, at.y, { steps: 5 });
  const card = page.locator(".map-card");
  await expect(card).toContainText("Munich");
  await expect(card).toContainText("See it on the Germany page");
  await expect(card.locator("img.map-card__photo")).toHaveAttribute(
    "src",
    /\/destinations\/cities\/munich\.webp$/,
  );
  await page.mouse.click(at.x, at.y);
  await expect(page).toHaveURL(/\/destinations\/germany\/?#munich$/);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a tap anywhere on a continent zooms it; the pins never take the tap", async ({ page }) => {
    await page.goto("/destinations");
    const dest = page.locator("#dest");
    await expect(dest).toHaveAttribute("data-view", "world");
    const at = await landPoint(page, "europe");
    await page.touchscreen.tap(at.x, at.y);
    await expect(dest).toHaveAttribute("data-view", "europe");
    await expect(page).toHaveURL(/\/destinations\/?$/);
    await expect(page.locator('.map-badge[data-continent="europe"]')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test("a city with a guide opens it, and the guide names the city", async ({ page }) => {
  await page.goto("/destinations");
  await page.locator('[data-city="boston"] a').click();
  await expect(page).toHaveURL(/\/city-guides\/boston\/?$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Boston");
});

test("a country card opens its page, with the numbers, the official links and its cities", async ({
  page,
}) => {
  await page.goto("/destinations");
  await page.locator('[data-country="germany"] .ccard__link').click();
  await expect(page).toHaveURL(/\/destinations\/germany\/?$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Germany");
  await expect(page.getByRole("heading", { name: "The numbers" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Straight from the source" })).toBeVisible();
  // Every number names its publisher, and the government's own pages open in this tab.
  await expect(
    page.locator('#numbers a[href^="https://data.worldbank.org/indicator/"]').first(),
  ).toBeVisible();
  await expect(page.locator('#official a[href^="https://"]')).toHaveCount(4);
  await expect(page.locator("#munich")).toBeAttached();
});

test("a city chip on the Destinations page jumps to that city on its country page", async ({
  page,
}) => {
  await page.goto("/destinations");
  await page.locator('[data-city="munich"] a').click();
  await expect(page).toHaveURL(/\/destinations\/germany\/?#munich$/);
  await expect(page.locator("#munich")).toBeInViewport();
});

test("a country page fits a phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/destinations/united-states");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("United States");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("on a phone the menu opens, lists every page and marks this one", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/pricing");
  await expect(page.locator(".header__nav")).toBeHidden();
  await page.locator(".menu__button").click();
  const menu = page.locator(".menu__panel");
  await expect(menu.getByRole("link")).toHaveText([
    "Home",
    "How it works",
    "Destinations",
    "City guides",
    "Resources",
    "Pricing",
  ]);
  await expect(menu.getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "Destinations" }).click();
  await expect(page).toHaveURL(/\/destinations\/?$/);
});

test("Home links each ready feature from its card", async ({ page }) => {
  await page.goto("/");
  await page.locator("#feature-destinations .feature__link").click();
  await expect(page).toHaveURL(/\/destinations\/?$/);
});

test("the pin-to-porch loop plays on screen, Pause stops it, and the headline and button stay usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator(".p2p")).toHaveAttribute("data-ready", "");
  // It comes after the flight card, which opens the page; it plays once it is on screen.
  await page.locator(".home-hero").scrollIntoViewIfNeeded();
  const frame = () =>
    page.evaluate(() =>
      [".p2p__cam", ".p2p__door", ".p2p__leaf"]
        .map((selector) => document.querySelector<HTMLElement>(selector)!.style.cssText)
        .join("|"),
    );
  const first = await frame();
  await expect.poll(frame).not.toBe(first);

  await page.getByRole("button", { name: "Pause animation" }).click();
  await expect(page.getByRole("button", { name: "Play animation" })).toBeVisible();
  const paused = await frame();
  await page.waitForTimeout(600);
  expect(await frame()).toBe(paused);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your whole move, in one plan.");
  await expect(
    page.getByRole("heading", { level: 2, name: "Pack light. Land ready." }),
  ).toBeVisible();
  // Nothing in the animation lies over the button: a click in its middle reaches it.
  const cta = page.getByRole("link", { name: "Start your move" });
  const box = (await cta.boundingBox())!;
  const hit = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x!, y!)?.closest("a")?.textContent?.trim(),
    [box.x + box.width / 2, box.y + box.height / 2],
  );
  expect(hit).toBe("Start your move");
});

test("the move-plan card shuffles routes, flies the plane, and the Pause switch stops it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.locator(".plan").scrollIntoViewIfNeeded();
  const visible = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".pass__route")].findIndex(
        (route) => getComputedStyle(route).visibility === "visible",
      ),
    );
  await expect.poll(visible).toBe(0);
  // Each route has five seconds.
  await expect.poll(visible, { timeout: 8000 }).toBe(1);

  const running = () =>
    page.evaluate(
      () =>
        document
          .querySelector(".pass")!
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === "running").length,
    );
  await page.mouse.move(5, 5);
  await expect.poll(running).toBeGreaterThan(5);
  await page.locator("label[for=pass-pause]").click();
  await page.mouse.move(5, 5);
  await expect.poll(running).toBe(0);
  await expect(page.locator(".pass__when-paused")).toBeVisible();
  await expect(page.locator(".pass__when-playing")).toBeHidden();
});

test("with reduced motion the card shows one route, its photo and the plane, standing still", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const shown = (selector: string) =>
    page.evaluate(
      (s) => [...document.querySelectorAll(s)].map((r) => getComputedStyle(r).visibility),
      selector,
    );
  expect(await shown(".pass__route")).toEqual(["visible", "hidden", "hidden", "hidden"]);
  expect(await shown(".pass__photo")).toEqual(["visible", "hidden", "hidden", "hidden"]);
  await page.locator(".plan").scrollIntoViewIfNeeded();
  await expect(page.locator(".pass__plane")).toBeVisible();
});

test("the pin-to-porch loop stops while it is off screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".p2p")).toHaveAttribute("data-ready", "");
  await page.locator(".home-hero").scrollIntoViewIfNeeded();
  const cam = () => page.locator(".p2p__cam").getAttribute("style");
  const shown = await cam();
  await expect.poll(cam).not.toBe(shown);
  await page.locator("#features-title").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const style = () => page.locator(".p2p__cam").getAttribute("style");
  const before = await style();
  await page.waitForTimeout(600);
  expect(await style()).toBe(before);
});

test("with reduced motion the pin-to-porch loop stands still on the door open to Boston, with Play", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".p2p")).toHaveAttribute("data-ready", "");
  await expect(page.getByRole("button", { name: "Play animation" })).toBeVisible();
  await expect(page.locator(".p2p__doorway img")).toBeVisible();
  const door = () => page.locator(".p2p__door").getAttribute("style");
  const before = await door();
  await page.waitForTimeout(600);
  expect(await door()).toBe(before);
});
