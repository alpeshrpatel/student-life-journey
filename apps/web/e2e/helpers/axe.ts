import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * Runs axe against the page as it stands and fails with `id: help (first target)` per violation.
 * No rule is disabled here; an exclusion needs a comment naming the story that removes it.
 */
export async function expectNoViolations(page: Page, name: string): Promise<void> {
  // Screens fade in; axe would measure colours mid-fade. Reduced motion makes the end state immediate.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  if (violations.length > 0) {
    for (const v of violations)
      console.log(
        "AXE",
        name,
        v.id,
        JSON.stringify(
          v.nodes.slice(0, 3).map((n) => ({
            html: n.html.slice(0, 160),
            why: n.any[0]?.message ?? n.failureSummary?.slice(0, 200),
          })),
        ),
      );
    await test.info().attach(`axe-${name}.json`, {
      body: JSON.stringify(violations, null, 2),
      contentType: "application/json",
    });
  }
  expect(
    violations.map((v) => `${v.id}: ${v.help} (${v.nodes[0]?.target.join(" ")})`),
    `axe on ${name}`,
  ).toEqual([]);
}
