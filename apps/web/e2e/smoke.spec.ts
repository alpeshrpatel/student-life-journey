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
  await expect(page).toHaveURL(/\/onboarding(#step-1)?$/);

  await page.getByLabel("Coming from").fill("Chicago");
  await page.getByLabel("Moving to").fill("Phoenix");
  await page.getByLabel("Arrival date").fill(daysFromToday(12));
  await page.getByLabel("Arrival time").fill("15:40");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Total monthly budget").fill("2400");
  await page.getByRole("radio", { name: "Still searching" }).click();
  await page.getByLabel("Monthly housing budget").fill("1250");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Step 3 of 3 · Getting around")).toBeVisible();
  await page.getByText("I am 16 or older").click();
  await page.getByRole("button", { name: "Show my plan" }).click();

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

test("signed-out visitor is sent to sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/signin$/);
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

test("signed-out visitors on / are sent to the landing page; /signin stays", async ({ page }) => {
  // The landing page is another origin: answer it locally instead of reaching the network.
  await page.route("https://slj-site.landed.workers.dev/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Landing</title><h1>Landing</h1>" }),
  );
  await page.goto("/signin");
  await expect(page).toHaveURL(/\/signin$/);
  await page.goto("/");
  await expect(page).toHaveURL("https://slj-site.landed.workers.dev/");
});
