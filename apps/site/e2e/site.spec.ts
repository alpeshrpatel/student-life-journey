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
