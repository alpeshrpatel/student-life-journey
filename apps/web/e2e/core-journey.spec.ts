import { expect, test } from "@playwright/test";
import { daysFromToday, nav, startAsGuest } from "./helpers/journey.js";

/**
 * One run through the journey a mover takes: start flow, dashboard, plan, tasks, housing numbers
 * (online and offline), settings. It uses only deterministic parts of the app and never leaves
 * localhost. Selectors are roles, labels and text; there are no sleeps.
 */
test.describe.serial("core journey", () => {
  test("a guest goes from the start flow to a saved housing option", async ({ page }) => {
    test.setTimeout(90_000);
    const hosts = new Set<string>();
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith("http")) hosts.add(url.host);
    });

    await test.step("start flow: five questions, no account, no email", async () => {
      await startAsGuest(page, 12);
      await expect(page.getByRole("heading", { name: "Amar, your plan is ready" })).toBeVisible();
      await page.getByRole("link", { name: "Open my dashboard" }).click();
      await expect(page).toHaveURL(/\/dashboard$/);
    });

    await test.step("dashboard: countdown, ranked priorities, and why one matters", async () => {
      // 11 to 13: the count is in Phoenix local time, which can trail the UTC date by a day.
      await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(
        /1[1-3] days until you land in Phoenix/,
        { timeout: 10_000 },
      );
      const priorities = page.getByRole("region", { name: "Top priorities" });
      await expect(priorities.getByRole("checkbox", { name: /^Complete: / }).first()).toBeVisible();
      await priorities.getByRole("button", { name: "Why is this important?" }).first().click();
      await expect(priorities.getByRole("button", { expanded: true })).toBeVisible();
    });

    await test.step("settings: add budgets so housing can give a verdict", async () => {
      await nav(page, "Settings");
      await page.getByLabel("Total monthly budget").fill("2400");
      await page.getByLabel("Monthly housing budget").fill("1250");
      await page.getByRole("button", { name: "Save changes" }).click();
      // Budgets do not change the plan, so the toast does not say it is updating.
      await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
    });

    await test.step("plan: four phases, a first-day list, a week of days", async () => {
      await nav(page, "Plan");
      for (const name of ["Before", "24 hours", "7 days", "Ongoing"]) {
        await expect(page.getByRole("tab", { name })).toBeVisible();
      }
      await page.getByRole("tab", { name: "24 hours" }).click();
      await expect(page.getByRole("checkbox", { name: /^Complete: / }).first()).toBeVisible();
      await page.getByRole("tab", { name: "7 days" }).click();
      await expect(page.getByText(/^Day 1\b/).first()).toBeVisible();
    });

    await test.step("tasks: add one, complete it, reopen it", async () => {
      await nav(page, "Tasks");
      await page.getByRole("button", { name: "Add task" }).click();
      await page.getByLabel("New task").fill("Buy a desk lamp");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText("Task added")).toBeVisible();
      // Keyboard, not click: the real checkbox is a 1px control under the fixed bottom tabs on a phone,
      // and check() reads a row that leaves the list at once as a failed toggle.
      await page.getByRole("checkbox", { name: "Complete: Buy a desk lamp" }).press("Space");
      await page.getByRole("radio", { name: "Completed" }).click();
      await expect(page.getByRole("checkbox", { name: "Reopen: Buy a desk lamp" })).toBeVisible();
      await page.getByRole("checkbox", { name: "Reopen: Buy a desk lamp" }).press("Space");
      await page.getByRole("radio", { name: "To do" }).click();
      await expect(page.getByRole("checkbox", { name: "Complete: Buy a desk lamp" })).toBeVisible();
    });

    await test.step("housing: real monthly cost against the budget, then a risk warning", async () => {
      await nav(page, "Housing");
      await page.getByRole("textbox", { name: /^Rent/ }).fill("1100");
      await page.getByRole("textbox", { name: "Utilities" }).fill("90");
      await page.getByRole("textbox", { name: "Internet" }).fill("50");
      await page.getByRole("textbox", { name: "Transportation" }).fill("70");
      await page.getByRole("textbox", { name: "Laundry" }).fill("30");
      await page.getByRole("button", { name: "Run the numbers" }).click();
      await expect(page.getByText("Tight on your budget", { exact: true })).toBeVisible();
      await expect(page.getByText("assumed", { exact: true })).toBeVisible();
      await page.getByRole("checkbox", { name: "offer no written lease" }).check();
      await page.getByRole("button", { name: "Run the numbers" }).click();
      await expect(
        page.getByRole("alert").filter({ hasText: "Potential risk detected." }),
      ).toBeVisible();
    });

    await test.step("housing offline: the numbers still work, saving waits for a connection", async () => {
      await page.context().setOffline(true);
      await page.getByRole("textbox", { name: /^Rent/ }).fill("900");
      await page.getByRole("button", { name: "Run the numbers" }).click();
      await expect(page.getByText("Compatible with your budget", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Save option" })).toBeDisabled();
      await page.context().setOffline(false);
      await expect(page.getByRole("button", { name: "Save option" })).toBeEnabled();
    });

    await test.step("housing: save the option and find it in the switcher", async () => {
      await page.getByRole("textbox", { name: "Listing name" }).fill("Studio on Oak Street");
      await page.getByRole("button", { name: "Run the numbers" }).click();
      await page.getByRole("button", { name: "Save option" }).click();
      await expect(page.getByText("Option saved")).toBeVisible();
      await expect(page.getByRole("button", { name: /^Studio on Oak Street/ })).toBeVisible();
    });

    await test.step("settings: a new arrival date moves the countdown", async () => {
      await nav(page, "Settings");
      await page.getByLabel("Arrival date").fill(daysFromToday(8));
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(page.getByText("Saved. Your plan is updating.")).toBeVisible();
      await nav(page, "Home");
      await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(
        /[7-9] days until you land in Phoenix/,
      );
    });

    await test.step("nothing left the building", () => {
      expect([...hosts]).toEqual(["localhost:8787"]);
    });
  });
});
