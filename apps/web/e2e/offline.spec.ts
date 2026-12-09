import { expect, test } from "@playwright/test";
import { nav } from "./helpers/journey.js";

test("the dashboard reopens offline from the saved copy", async ({ page, context }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^India/ }).click();
  await page.getByRole("button", { name: /^Canada/ }).click();
  await page.getByRole("button", { name: /^Toronto/ }).click();
  await page.getByRole("button", { name: "Next: a few quick questions" }).click();
  for (const answer of [
    "Education",
    "Full-time student",
    "Solo mission",
    "3 – 6 months",
    "Not sure yet",
  ]) {
    await page.getByRole("button", { name: answer }).click();
  }
  await page.getByText("I am 16 or older", { exact: true }).click();
  await page.getByRole("button", { name: "Continue without email" }).click();
  await page.getByRole("link", { name: "Open my dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const heading = page.getByRole("heading", { level: 1 }).first();
  await expect(heading).toContainText("until you land in Toronto");

  // The worker takes over on the next load; the saved copy is written a moment after the data arrives.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(2_500);
  await page.reload();
  await expect(heading).toContainText("until you land in Toronto");

  await context.setOffline(true);
  await page.reload();
  await expect(heading).toContainText("until you land in Toronto");
  await expect(page.getByTestId("offline-bar")).toContainText("Offline — showing saved data");

  // Home loads the task list for its Recommended rail, so Tasks opens from the saved copy too.
  await page.getByRole("link", { name: "Tasks" }).first().click();
  await expect(page.getByRole("checkbox", { name: /^Complete: / }).first()).toBeVisible();

  // A screen never opened while connected says so instead of loading forever.
  await nav(page, "Plan");
  await expect(page.getByText("You're offline.")).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByTestId("offline-bar")).toBeEmpty();
});
