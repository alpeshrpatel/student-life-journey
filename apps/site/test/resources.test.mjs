// Checks the built Resources page (S-R2-066, S-R2-069). Run after `astro build`.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { cities } from "../src/content/cities.ts";
import { needs, resources, sites } from "../src/content/resources.ts";

const html = readFileSync(new URL("../dist/resources/index.html", import.meta.url), "utf8");
const links = [...html.matchAll(/<a\b([^>]*)>/g)].map((match) => match[1]);
const text = html
  .replace(/<head>[\s\S]*<\/head>/, "")
  .replace(/<(style|svg)[\s\S]*?<\/\1>/g, "")
  .replace(/<[^>]+>/g, " ")
  .replace(/\s+/g, " ");

test("one h1, a canonical link and one labelled section per group", () => {
  assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/[^"]+\/resources"/);
  for (const group of resources.groups) {
    assert.match(
      html,
      new RegExp(`<section[^>]*id="${group.id}"[^>]*aria-labelledby="${group.id}-title"`),
    );
  }
});

test("every site is listed once, with a safe external link", () => {
  assert.equal(new Set(sites.map((site) => site.url)).size, sites.length, "duplicate url");
  assert.equal(new Set(sites.map((site) => site.name)).size, sites.length, "duplicate name");
  const groups = new Set(resources.groups.map((group) => group.id));
  for (const site of sites) {
    assert.match(site.url, /^https:\/\//, site.name);
    assert.ok(groups.has(site.group), `${site.name}: unknown group`);
    const tag = links.find((attrs) => attrs.includes(`href="${site.url}"`));
    assert.ok(tag, `${site.name} is not on the page`);
    assert.match(tag, /target="_blank"/);
    assert.match(tag, /rel="noopener noreferrer"/);
  }
  for (const group of resources.groups) {
    assert.ok(
      sites.some((site) => site.group === group.id),
      `${group.title} is empty`,
    );
  }
});

test("the count line matches the data", () => {
  assert.ok(
    text.includes(
      `${sites.length} sites in ${resources.groups.length} groups, and ${cities.length} city guides`,
    ),
  );
});

test("every need leads to a group, and its starters are in that group", () => {
  for (const need of needs) {
    assert.match(html, new RegExp(`href="#${need.group}"`), need.label);
    for (const name of need.starters) {
      assert.equal(
        sites.find((site) => site.name === name)?.group,
        need.group,
        `${need.label}: ${name}`,
      );
    }
  }
});

test("every city has a photo, a credit and its links", () => {
  const credits = JSON.parse(
    readFileSync(new URL("../src/content/photo-credits.json", import.meta.url), "utf8"),
  );
  for (const city of cities) {
    assert.ok(existsSync(new URL(`../public/cities/${city.id}.webp`, import.meta.url)), city.name);
    assert.match(credits[city.id]?.licence ?? "", /^(CC0|Public domain|CC BY)/i, city.name);
    assert.ok(html.includes(credits[city.id].source), `${city.name}: credit link`);
    for (const name of city.subreddits)
      assert.ok(html.includes(`https://www.reddit.com/r/${name}/`), name);
  }
});

test("the page makes no ranking claim", () => {
  assert.doesNotMatch(text, /\b(best|recommended|top rated|most popular)\b|#1\b/i);
});

test("the page says ratings are not available yet", () => {
  assert.match(html, /Ratings and comments are coming/);
});
