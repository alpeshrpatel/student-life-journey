// Size limits for the Resources page (S-R2-072). Run after `astro build`.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const dist = new URL("../dist/", import.meta.url);
const html = readFileSync(new URL("resources/index.html", dist), "utf8");
const size = (path) => statSync(new URL(path, dist)).size;
const referenced = (extension) =>
  [...html.matchAll(new RegExp(`(?:href|src)="/([^"]+\\.${extension})"`, "g"))].map((m) => m[1]);

test("HTML, CSS and JavaScript stay within 120 KB (raised from 90 by the founder, 2026-12-03)", () => {
  const assets = ["resources/index.html", ...referenced("css"), ...referenced("js")];
  const total = assets.reduce((sum, name) => sum + size(name), 0);
  assert.ok(
    total <= 120 * 1024,
    `${total} bytes: ${assets.map((n) => `${n} ${size(n)}`).join(", ")}`,
  );
});
test("JavaScript stays within 30 KB", () => {
  const total = referenced("js").reduce((sum, name) => sum + size(name), 0);
  assert.ok(total > 0 && total <= 30 * 1024, `${total} bytes`);
});
test("no icon is over 6 KB and no city photo over 160 KB", () => {
  for (const name of readdirSync(new URL("logos/", dist)).filter((n) => n.endsWith(".webp"))) {
    assert.ok(size(`logos/${name}`) <= 6 * 1024, name);
  }
  for (const name of readdirSync(new URL("cities/", dist))) {
    assert.ok(size(`cities/${name}`) <= 160 * 1024, name);
  }
});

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
