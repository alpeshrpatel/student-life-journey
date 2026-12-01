import { expect, type Page } from "@playwright/test";

/** Signs in through the test-only endpoint; the session cookie lands in the page's context. */
export async function signIn(page: Page, email: string): Promise<void> {
  const response = await page.request.post("/api/test/session", {
    headers: { "x-test-support-token": process.env.TEST_SUPPORT_TOKEN ?? "local-test-token" },
    data: { email, name: "Alex Rivera" },
  });
  expect(response.status(), "test sign-in").toBe(200);
}
