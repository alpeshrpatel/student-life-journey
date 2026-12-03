// Checks the committed site icons (S-R2-065). Run after `astro build`.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { logoSlug, sites } from "../src/content/resources.ts";

const dir = new URL("../public/logos/", import.meta.url);
const files = readdirSync(dir).filter((name) => name !== "LICENSES.md");
const table = readFileSync(new URL("LICENSES.md", dir), "utf8");
const html = readFileSync(new URL("../dist/resources/index.html", import.meta.url), "utf8");

test("every icon is small, used by a site and listed with its source", () => {
  const slugs = new Set(sites.map((site) => logoSlug(site.name)));
  let total = 0;
  for (const name of files) {
    const { size } = statSync(new URL(name, dir));
    total += size;
    assert.match(name, /\.(webp|svg)$/, name);
    assert.ok(size <= 6 * 1024, `${name}: ${size} bytes`);
    assert.ok(slugs.has(name.replace(/\.(webp|svg)$/, "")), `${name} belongs to no site`);
    assert.match(table, new RegExp(`\\|\\s*${name}\\s*\\|`), `${name} has no row in LICENSES.md`);
  }
  assert.ok(total <= 150 * 1024, `${total} bytes in all`);
});

test("every site shows one tile: its icon or its first letter", () => {
  const tiles = html.match(/<span class="logo"[^>]*>/g) ?? [];
  assert.equal(tiles.length, sites.length);
  for (const name of files) assert.ok(html.includes(`src="/logos/${name}"`), name);
});

test("images come from this site and never announce themselves", () => {
  assert.equal(html.match(/loading="eager"/g)?.length, 1);
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(tag, /src="\/(logos|cities)\//);
    assert.match(tag, /alt(="")?[\s/>]/);
    // Only the first slideshow photo loads at once: it is the largest thing on the first screen.
    assert.match(
      tag,
      /src="\/cities\/[^"]+" alt="" width="960" height="640" loading="eager"|loading="lazy"/,
    );
    assert.match(tag, /width="\d+"/);
  }
});
