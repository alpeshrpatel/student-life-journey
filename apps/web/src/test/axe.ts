import axe from "axe-core";
import { expect } from "vitest";

/** Runs axe on `container` and fails with the rule ids when it finds a violation. */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const result = await axe.run(container, {
    // jsdom has no layout engine, so colour contrast cannot be computed here.
    rules: { "color-contrast": { enabled: false } },
  });
  expect(result.violations.map((violation) => violation.id)).toEqual([]);
}
