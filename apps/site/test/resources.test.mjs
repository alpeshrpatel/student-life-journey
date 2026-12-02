// Checks the Resources page (no story). Run after `astro build`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { resources, sites } from "../src/content/resources.ts";

const html = readFileSync(new URL("../dist/resources/index.html", import.meta.url), "utf8");
const links = [...html.matchAll(/<a\b([^>]*)>/g)].map((match) => match[1]);

test("one h1, a canonical link and one section per group", () => {
  assert.equal(html.match(/<h1[\s>]/g)?.length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/[^"]+\/resources"/);
  assert.equal(html.match(/<h2[\s>]/g)?.length, resources.groups.length);
});

test("every site is listed once, with a safe external link", () => {
  const urls = sites.map((site) => site.url);
  assert.equal(new Set(urls).size, urls.length, "duplicate url");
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

test("each group can be reached from the jump links", () => {
  for (const group of resources.groups) {
    assert.match(html, new RegExp(`href="#${group.id}"`));
    assert.match(html, new RegExp(`<section[^>]*id="${group.id}"`));
  }
});

test("the page says ratings are not available yet", () => {
  assert.match(html, /Ratings and comments are coming/);
});
