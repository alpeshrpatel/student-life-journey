// Checks what the landing page says (S-R2-057). Run after `astro build`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { features, landing } from "../src/content/landing.ts";

const html = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");

/** Visible text: no head, styles or tags. */
const text = html
  .replace(/<head>[\s\S]*<\/head>/, "")
  .replace(/<(style|svg)[\s\S]*?<\/\1>/g, "")
  .replace(/<[^>]+>/g, " ")
  .replace(/&#39;|&#x27;/g, "'")
  .replace(/\s+/g, " ");

const links = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((match) => ({
  href: match[1],
  label: match[2].replace(/<[^>]+>/g, "").trim(),
}));

test("one h1 with the promise, and three start links (hero animation, hero, closing section) into the app", () => {
  const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((match) => match[1].trim());
  assert.deepEqual(h1, ["Know what to do next."]);
  const starts = links.filter((link) => link.label === landing.cta);
  assert.equal(starts.length, 3);
  for (const link of starts) assert.match(link.href, /^https?:\/\/[^/]+\/signin$/);
});

test("the opening animation has its reserved space, before the headline", () => {
  const slot = html.indexOf('data-slot="opening-animation"');
  assert.ok(slot >= 0);
  assert.ok(slot < html.indexOf("<h1"));
});

test("the worked example adds up and is labelled as an example", () => {
  const { rows, total, caption } = landing.realCost;
  assert.equal(
    rows.reduce((sum, row) => sum + row.amount, 0),
    total,
  );
  assert.match(caption, /example/i);
});

test("features that have not shipped are labelled Coming soon and lead nowhere", () => {
  assert.deepEqual(features, { plan: false, housing: false });
  assert.equal(text.split(landing.comingSoon).length - 1, 2);
  for (const shown of [landing.journey.soonLead, landing.realCost.soonBody]) {
    assert.ok(text.includes(shown), shown);
  }
  // No present-tense promise and no link into a screen that is still empty.
  assert.ok(!text.includes(landing.realCost.link));
  assert.ok(!links.some((link) => /\/(plan|housing)$/.test(link.href)));
  assert.doesNotMatch(text, /offline/i);
});

test("no forbidden claim appears", () => {
  for (const phrase of [
    /guaranteed/i,
    /verified listings/i,
    /find you an apartment/i,
    /AI knows best/i,
    /testimonial/i,
    /\d[\d,]*\+? (students|users|movers)/i,
  ]) {
    assert.doesNotMatch(text, phrase);
  }
  // "visa" only in the "We don't do" line.
  assert.equal(text.match(/visa/gi)?.length, 1);
  assert.match(text, /Listings, bookings, visas, courses\./);
});

test("there are no empty links", () => {
  for (const link of links) {
    assert.ok(link.href !== "" && link.href !== "#", `"${link.label}" goes nowhere`);
  }
});
