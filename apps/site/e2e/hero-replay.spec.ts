import { expect, type Page, test } from "@playwright/test";

const stage = '[data-slot="opening-animation"]';

/** The furthest any animation in the stage has played, in milliseconds. */
const playedFor = (page: Page) =>
  page.evaluate((selector) => {
    const animations = document.querySelector(selector)!.getAnimations({ subtree: true });
    return Math.max(...animations.map((animation) => Number(animation.currentTime)));
  }, stage);

test("hovering the hero does not restart it while it plays, and replays it once it has finished", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/how-it-works");
  await page.waitForTimeout(1500);
  const before = await playedFor(page);

  await page.hover(stage);
  await page.mouse.move(10, 10);
  await page.hover(stage);
  expect(await playedFor(page)).toBeGreaterThan(before);

  // The story takes 7.5 s; wait it out, then enter the stage again.
  await page.waitForTimeout(8000);
  await page.mouse.move(10, 10);
  await page.hover(stage);
  await page.waitForTimeout(300);
  expect(await playedFor(page)).toBeLessThan(2000);
});
