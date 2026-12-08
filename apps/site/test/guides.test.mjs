// The city guide data files: shape, link rules and the built pages (docs/plan/site/CITY_GUIDES.md).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { cities } from "../src/content/cities.ts";
import { usEssentials } from "../src/content/guides/us-essentials.ts";

const guides = {};
for (const city of cities) {
  const mod = await import(`../src/content/guides/${city.id}.ts`);
  guides[city.id] = Object.values(mod)[0];
}

const urlsOf = (guide) => {
  const { transit, food, community, essentials } = guide;
  return [
    ...transit.modes.map((m) => m.url),
    ...transit.passes.map((p) => p.url),
    ...transit.apps.map((a) => a.url),
    food.michelin.url,
    food.michelin.starredUrl,
    food.michelin.bibUrl,
    ...community.offices.map((o) => o.url),
    community.meetupUrl,
    ...essentials.map((e) => e.url),
  ].filter(Boolean);
};

test("every city has a guide file with its own id and a recent check date", () => {
  for (const city of cities) {
    const guide = guides[city.id];
    assert.equal(guide.id, city.id);
    assert.match(guide.checked, /^\d{4}-\d{2}-\d{2}$/, city.id);
    assert.ok(new Date(guide.checked) <= new Date(), `${city.id}: check date is in the future`);
    assert.ok(guide.hoods.length >= 4, `${city.id}: neighbourhoods`);
    assert.ok(guide.food.areas.length >= 4, `${city.id}: food areas`);
    assert.ok(guide.transit.modes.length >= 2, `${city.id}: transit`);
  }
});

test("links are https and none is a chat invite we cannot check", () => {
  for (const guide of Object.values(guides)) {
    for (const url of [...urlsOf(guide), ...usEssentials.map((e) => e.url)]) {
      const parsed = new URL(url);
      assert.equal(parsed.protocol, "https:", url);
      assert.doesNotMatch(parsed.hostname, /(^|\.)(whatsapp\.com|t\.me|telegram\.(me|org))$/, url);
    }
  }
});

test("Michelin links go to guide.michelin.com, and a city without a selection says so", () => {
  for (const guide of Object.values(guides)) {
    const { michelin } = guide.food;
    for (const url of [michelin.url, michelin.starredUrl, michelin.bibUrl].filter(Boolean)) {
      assert.equal(new URL(url).hostname, "guide.michelin.com", url);
    }
    if (!michelin.covered) assert.match(michelin.note, /no Michelin|no restaurant selection/i);
  }
});

test("the built guide shows its tabs, a Michelin link and the group submission slot", () => {
  for (const city of cities) {
    const html = readFileSync(
      new URL(`../dist/city-guides/${city.id}/index.html`, import.meta.url),
      "utf8",
    );
    for (const tab of ["Getting around", "Food", "Community", "Neighbourhoods", "Essentials"]) {
      assert.ok(html.includes(`<span>${tab}</span>`), `${city.id}: ${tab} tab`);
    }
    assert.ok(html.includes("guide.michelin.com"), `${city.id}: Michelin link`);
    assert.ok(html.includes("data-submit-slot"), `${city.id}: group submission slot`);
    assert.ok(html.includes("Checked 6 December 2026"), `${city.id}: last-checked date`);
    assert.doesNotMatch(html, /chat\.whatsapp\.com|t\.me\//, `${city.id}: no invite links`);
  }
});

test("every card in every guide has a licensed photo, a file and a credit (CLAUDE.md, Images)", async () => {
  const { photoSlots } = await import("../src/content/guides/photo-slots.ts");
  const credits = JSON.parse(
    readFileSync(new URL("../src/content/guides/photo-credits.json", import.meta.url), "utf8"),
  );
  const titles = new Set();
  for (const city of cities) {
    for (const slot of await photoSlots(city)) {
      const key = `${city.id}/${slot.key}`;
      const credit = credits[key];
      assert.ok(
        credit,
        `${key}: no photo (fix its photoQuery and run scripts/fetch-guide-photos.mjs)`,
      );
      assert.match(credit.licence, /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i, key);
      assert.ok(credit.source.startsWith("https://commons.wikimedia.org/"), key);
      assert.ok(
        existsSync(new URL(`../public/guides/${key}.webp`, import.meta.url)),
        `${key}: file missing`,
      );
      assert.ok(!titles.has(credit.title), `${key}: same photo used twice`);
      titles.add(credit.title);
    }
  }
});
