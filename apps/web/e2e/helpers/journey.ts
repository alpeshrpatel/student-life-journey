import { expect, type Page } from "@playwright/test";

/** `YYYY-MM-DD`, this many days after today in UTC. */
export function daysFromToday(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Opens a screen from the bottom tabs on a phone or the sidebar on a desktop (only one is shown).
 * Screens without a phone tab (Plan, Places, Documents, Rule changes) sit in the More sheet.
 */
export async function nav(page: Page, name: string): Promise<void> {
  // The sidebar's Settings link also names the signed-in person, so it only starts with the word.
  const link = page.getByRole(
    "link",
    name === "Settings" ? { name: /^Settings/ } : { name, exact: true },
  );
  if ((await link.count()) === 0) {
    await page.getByRole("button", { name: "More", exact: true }).click();
  }
  await link.first().click();
}

/** The start flow as a first-time guest: route, five questions, a name, no email. */
export async function startAsGuest(page: Page, arrivalInDays: number): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: /^India/ }).click();
  await page.getByRole("button", { name: /^United States/ }).click();
  await page.getByRole("button", { name: /^Phoenix/ }).click();
  await page.getByRole("button", { name: "Next: a few quick questions" }).click();
  await page.getByRole("button", { name: "Education" }).click();
  await page.getByRole("button", { name: "Full-time student" }).click();
  await page.getByRole("button", { name: "Solo mission" }).click();
  await page.getByRole("button", { name: "I know my date" }).click();
  await page.getByLabel("Arrival date in United States").fill(daysFromToday(arrivalInDays));
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Not sure yet" }).click();
  await page.getByLabel("Your first name (optional)").fill("Amar");
  await page.getByText("I am 16 or older", { exact: true }).click();
  await page.getByRole("button", { name: "Continue without email" }).click();
  await expect(page).toHaveURL(/\/welcome$/);
}
