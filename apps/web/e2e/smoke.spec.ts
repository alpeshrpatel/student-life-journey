import { expect, test } from "@playwright/test";
import { signIn } from "./helpers/session.js";

/** `YYYY-MM-DD`, this many days after today in UTC. */
function daysFromToday(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

test("new mover reaches a personalised dashboard", async ({ page }) => {
  await signIn(page, `e2e+${Date.now()}@example.com`);
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding(#route)?$/);

  // Route: flag tiles, then a city chip.
  await page.getByRole("button", { name: /^India/ }).click();
  await page.getByRole("button", { name: /^United States/ }).click();
  await page.getByRole("button", { name: /^Phoenix/ }).click();
  await page.getByRole("button", { name: "Next: a few quick questions" }).click();

  // Five quick questions; choosing an option moves on.
  await page.getByRole("button", { name: "Education" }).click();
  await page.getByRole("button", { name: "Full-time student" }).click();
  await page.getByRole("button", { name: "Solo mission" }).click();
  await page.getByRole("button", { name: "I know my date" }).click();
  await page.getByLabel("Arrival date in United States").fill(daysFromToday(12));
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Not sure yet" }).click();

  // Name and email, no account.
  await page.getByLabel("Your first name (optional)").fill("Amar");
  await page.getByLabel("Email (optional)").fill("amar@example.com");
  await page.getByText("I am 16 or older").click();
  await page.getByRole("button", { name: "Build my plan" }).click();

  await expect(page).toHaveURL(/\/welcome$/);
  await expect(page.getByRole("heading", { name: "Amar, your plan is ready" })).toBeVisible();
  await page.getByRole("link", { name: "Open my dashboard" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  // 11 to 13: the count is in Phoenix local time, which can trail the UTC date the test used by a day.
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(/1[1-3] days until you land in Phoenix/);
  // The baseline plan was built at onboarding and the dashboard ranks it (S-R1-017, S-R1-072).
  const priorities = page.getByRole("region", { name: "Top priorities" });
  await expect(priorities).toBeVisible();
  await expect(priorities.getByRole("checkbox", { name: /^Complete: / }).first()).toBeVisible();

  await page.reload();
  await expect(heading).toHaveText(/1[1-3] days until you land in Phoenix/);
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("open access: a first-time visitor gets straight to onboarding with no sign-in", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/onboarding(#route)?$/);
  await expect(page.getByRole("heading", { name: "Where's your next chapter?" })).toBeVisible();
});

test("open access: the site's /signin link and / both open the app, not the landing page", async ({
  page,
}) => {
  await page.goto("/signin");
  await expect(page).toHaveURL(/\/onboarding(#route)?$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/onboarding(#route)?$/);
});
