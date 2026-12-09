// The city guide data files: shape, link rules and the built pages (docs/plan/site/CITY_GUIDES.md).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { cities } from "../src/content/cities.ts";
import { countries } from "../src/content/guides/countries.ts";

const guides = {};
for (const city of cities) {
  const mod = await import(`../src/content/guides/${city.id}.ts`);
  guides[city.id] = Object.values(mod)[0];
}

const urlsOf = (guide) => {
  const { transit, food, community, essentials, profile } = guide;
  return [
    profile.population.url,
    profile.rent.url,
    profile.climate.url,
    profile.salesTax.url,
    profile.incomeTax.url,
    profile.minWage.url,
    ...profile.careers.employers.map((e) => e.url),
    ...profile.careers.boards.map((b) => b.url),
    ...profile.rules.map((r) => r.url),
    ...profile.news.map((n) => n.url),
    ...profile.channels.map((c) => c.url),
    ...profile.safety.map((s) => s.url),
    ...transit.modes.map((m) => m.url),
    ...transit.passes.map((p) => p.url),
    ...transit.apps.map((a) => a.url),
    food.michelin?.url,
    food.michelin?.starredUrl,
    food.michelin?.bibUrl,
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
    const kit = countries[guide.country];
    const national = [...kit.essentials, ...kit.careers, ...kit.rules].map((e) => e.url);
    for (const url of [...urlsOf(guide), ...national]) {
      const parsed = new URL(url);
      assert.equal(parsed.protocol, "https:", url);
      assert.doesNotMatch(parsed.hostname, /(^|\.)(whatsapp\.com|t\.me|telegram\.(me|org))$/, url);
    }
  }
});

test("Michelin links go to guide.michelin.com, and a city without a selection says so", () => {
  for (const guide of Object.values(guides)) {
    const { michelin } = guide.food;
    if (!michelin) continue;
    for (const url of [michelin.url, michelin.starredUrl, michelin.bibUrl].filter(Boolean)) {
      assert.equal(new URL(url).hostname, "guide.michelin.com", url);
    }
    if (!michelin.covered) assert.match(michelin.note, /no Michelin|no restaurant selection/i);
  }
});

test("every guide fills the common layout with sourced numbers (CITY_GUIDES.md)", () => {
  for (const [id, { profile: p }] of Object.entries(guides)) {
    assert.ok(p.tagline.length > 20 && p.badges.length >= 2, `${id}: cover words`);
    assert.ok(p.population.value > 100_000, `${id}: population`);
    const { studio, oneBed, twoBed } = p.rent;
    assert.ok((studio ?? 0) <= oneBed && oneBed <= twoBed, `${id}: rents rise with size`);
    assert.ok(oneBed > (p.rent.perWeek ? 200 : 500), `${id}: a plausible rent`);
    if (guides[id].country === "us")
      assert.match(p.rent.source, /^HUD FY20\d\d Fair Market Rents/, `${id}: rent source`);
    assert.match(p.climate.source, /1991-2020/, `${id}: climate normals period`);
    assert.equal(p.climate.highs.length, 12, `${id}: twelve highs`);
    assert.equal(p.climate.lows.length, 12, `${id}: twelve lows`);
    p.climate.highs.forEach((high, m) => assert.ok(high > p.climate.lows[m], `${id}: month ${m}`));
    assert.ok(p.salesTax.rate > 0 && p.salesTax.rate <= 25, `${id}: sales tax`);
    assert.ok(p.minWage.amount >= 7.25 && p.minWage.amount < 40, `${id}: minimum wage`);
    assert.match(p.minWage.since, /^\d{4}-\d{2}-\d{2}$/, `${id}: minimum wage date`);
    for (const fact of [p.population, p.rent, p.climate, p.salesTax, p.incomeTax, p.minWage]) {
      assert.ok(fact.source.length > 3, `${id}: every number names its source`);
    }
    assert.ok(p.fit.good.length >= 3 && p.fit.think.length >= 3, `${id}: fit lists`);
    assert.ok(p.facts.length >= 3, `${id}: quick facts`);
    assert.ok(p.careers.employers.length >= 3, `${id}: employers`);
    assert.ok(p.careers.boards.length >= 1, `${id}: job boards`);
    assert.ok(p.rules.length >= 3, `${id}: rules`);
    assert.ok(p.news.length >= 3, `${id}: news`);
    assert.ok(p.channels.length >= 4, `${id}: official channels`);
    assert.ok(p.safety.length >= 2, `${id}: safety`);
    assert.equal(p.firstWeek.length, 5, `${id}: first week`);
  }
});

test("the built guide shows every chapter in the same order, a Michelin link and the group slot", () => {
  const chapters = [
    "decide",
    "meet",
    "money",
    "hoods",
    "transit",
    "careers",
    "rules",
    "food",
    "people",
    "news",
    "safety",
    "first-week",
  ];
  for (const city of cities) {
    const html = readFileSync(
      new URL(`../dist/city-guides/${city.id}/index.html`, import.meta.url),
      "utf8",
    );
    const at = chapters.map((id) => html.indexOf(`id="${id}"`));
    at.forEach((index, i) => assert.ok(index > 0, `${city.id}: chapter ${chapters[i]}`));
    assert.deepEqual(
      [...at].sort((a, b) => a - b),
      at,
      `${city.id}: chapter order`,
    );
    for (const id of chapters) assert.ok(html.includes(`href="#${id}"`), `${city.id}: rail ${id}`);
    if (guides[city.id].food.michelin)
      assert.ok(html.includes("guide.michelin.com"), `${city.id}: Michelin link`);
    assert.ok(html.includes("data-submit-slot"), `${city.id}: group submission slot`);
    assert.ok(html.includes("Checked 9 December 2026"), `${city.id}: last-checked date`);
    assert.ok(html.includes('class="explore"'), `${city.id}: Resources loop at the bottom`);
    assert.ok(html.includes("www.yelp.com/search"), `${city.id}: Yelp searches`);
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
