// Motion rules for the Resources page (S-R2-070). Page size limits were removed (founder, 2026-12-09).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("motion hides nothing without support, and moves only cheap properties (S-R2-070)", () => {
  const css = readFileSync(new URL("../src/styles/resources-motion.css", import.meta.url), "utf8");
  assert.ok(
    css
      .trimStart()
      .replace(/\/\*[\s\S]*?\*\//, "")
      .trimStart()
      .startsWith("@media (prefers-reduced-motion: no-preference)"),
  );
  assert.ok(
    css.indexOf("animation-timeline") > css.indexOf("@supports (animation-timeline: view())"),
  );
  const frames = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1]);
  assert.ok(frames.length > 0);
  for (const body of frames) {
    for (const [, property] of body.matchAll(/^\s+([a-z-]+):/gm)) {
      assert.ok(
        ["opacity", "translate", "scale", "rotate", "transform", "box-shadow"].includes(property),
        property,
      );
    }
  }
});
