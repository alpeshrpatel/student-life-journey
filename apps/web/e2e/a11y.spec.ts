import { expect, test, type Page } from "@playwright/test";
import { expectNoViolations } from "./helpers/axe.js";
import { nav, startAsGuest } from "./helpers/journey.js";

async function settled(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
}

async function openDashboard(page: Page): Promise<void> {
  await page.getByRole("link", { name: "Open my dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("accessibility: signed out", () => {
  for (const path of ["/legal/privacy", "/legal/terms", "/this-page-does-not-exist"]) {
    test(`${path} has no axe violations`, async ({ page }) => {
      await page.goto(path);
      await settled(page);
      await expectNoViolations(page, path);
    });
  }

  test("the start flow has no axe violations on its first screen", async ({ page }) => {
    await page.goto("/");
    await settled(page);
    await expectNoViolations(page, "start-route");
  });
});

test.describe.serial("accessibility: a guest with a plan", () => {
  test("every screen has no axe violations", async ({ page }) => {
    test.setTimeout(120_000);
    await startAsGuest(page, 12);
    await settled(page);
    await expectNoViolations(page, "welcome");

    await openDashboard(page);
    await settled(page);
    await expectNoViolations(page, "dashboard");

    const priorities = page.getByRole("region", { name: "Top priorities" });
    await priorities.getByRole("button", { name: "Why is this important?" }).first().click();
    await expectNoViolations(page, "dashboard-reason-open");

    await nav(page, "Plan");
    await settled(page);
    for (const name of ["Before", "24 hours", "7 days", "Ongoing"]) {
      await page.getByRole("tab", { name }).click();
      await expectNoViolations(page, `plan-${name}`);
    }

    await nav(page, "Tasks");
    await settled(page);
    await expectNoViolations(page, "tasks-todo");
    await page.getByRole("button", { name: "Add task" }).click();
    await expectNoViolations(page, "tasks-add-form");
    await page.getByRole("radio", { name: "Completed" }).click();
    await expectNoViolations(page, "tasks-completed");

    await nav(page, "Housing");
    await settled(page);
    await expectNoViolations(page, "housing-empty");
    await page.getByRole("textbox", { name: /^Rent/ }).fill("1100");
    await page.getByRole("checkbox", { name: "offer no written lease" }).check();
    await page.getByRole("button", { name: "Run the numbers" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Potential risk" })).toBeVisible();
    await expectNoViolations(page, "housing-result-risk");

    for (const [screen, label] of [
      ["Places", "places"],
      ["Visa", "visa"],
      ["Documents", "documents"],
      ["Rule changes", "rules"],
      ["Settings", "settings"],
    ] as const) {
      await nav(page, screen);
      await settled(page);
      await expectNoViolations(page, label);
    }
  });
});

test.describe("keyboard and motion", () => {
  test("the first Tab stops on Skip to content, and Enter lands in main", async ({ page }) => {
    await startAsGuest(page, 12);
    await openDashboard(page);
    await settled(page);
    await page.reload();
    await settled(page);
    await expect(page.locator("a[href='#main']")).toBeAttached();
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: /skip to (main )?content/i });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.closest("main") !== null))
      .toBe(true);
  });

  test("bottom tabs are at least 44 px tall", async ({ page, isMobile }, info) => {
    test.skip(info.project.name !== "chromium", "phone layout only");
    void isMobile;
    await startAsGuest(page, 12);
    await openDashboard(page);
    await settled(page);
    const tabs = page.getByRole("navigation").last().getByRole("link");
    const count = await tabs.count();
    for (let i = 0; i < count; i += 1) {
      const box = await tabs.nth(i).boundingBox();
      expect(box?.height ?? 0, `tab ${i}`).toBeGreaterThanOrEqual(44);
    }
  });

  test("reduced motion stops CSS animations on the start screen", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await settled(page);
    const running = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a instanceof CSSAnimation && a.playState === "running")
        .map((a) => (a as CSSAnimation).animationName),
    );
    expect(running).toEqual([]);
  });
});
