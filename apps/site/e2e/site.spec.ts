import { expect, test } from "@playwright/test";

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

test("a city with a guide opens it, and the guide names the city", async ({ page }) => {
  await page.goto("/destinations");
  await page.locator('[data-city="boston"] a').click();
  await expect(page).toHaveURL(/\/city-guides\/boston\/?$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Boston");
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

test("Home links each ready feature, and the map land loads from this site", async ({ page }) => {
  const svg = page.waitForResponse((response) => response.url().endsWith("/world-dots.svg"));
  await page.goto("/");
  expect((await svg).status()).toBe(200);
  await page.locator("#feature-destinations a").click();
  await expect(page).toHaveURL(/\/destinations\/?$/);
});

test("the move-plan card shuffles routes, flies the plane, and the Pause switch stops it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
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

test("with reduced motion the card shows one route and the plane mid-flight, standing still", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const routes = await page.evaluate(() =>
    [...document.querySelectorAll(".pass__route")].map((r) => getComputedStyle(r).visibility),
  );
  expect(routes).toEqual(["visible", "hidden", "hidden", "hidden"]);
  await expect(page.locator(".plane")).toBeVisible();
});
