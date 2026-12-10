// Checks the Destinations data and the built country pages (docs/plan/site/DESTINATIONS.md).
// Run after `astro build`: the built-page checks read dist/.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { allCountries, allPlaces, continents } from "../src/content/destinations.ts";

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const facts = json("src/content/destination-facts.json");
const photoCredits = json("src/content/destination-photo-credits.json");
const guideCredits = json("src/content/photo-credits.json");
const linkStatus = json("src/content/destination-link-status.json");
const page = (name) => readFileSync(new URL(`../dist/${name}/index.html`, import.meta.url), "utf8");
const FREE = /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i;

/** Every link the data holds: official pages of a country, a city's own site and its universities. */
const allLinks = allCountries.flatMap((country) => [
  ...Object.values(country.links),
  ...country.cities.flatMap((city) => [
    ...(city.site ? [{ name: city.name, url: city.site }] : []),
    ...city.unis,
  ]),
]);

test("country and city ids are unique, and every country sits on one continent", () => {
  const countryIds = allCountries.map((country) => country.id);
  assert.equal(new Set(countryIds).size, countryIds.length, "country ids");
  assert.equal(
    new Set(allCountries.map((country) => country.code)).size,
    allCountries.length,
    "country codes",
  );
  const cityIds = allPlaces.map((place) => place.id);
  assert.equal(new Set(cityIds).size, cityIds.length, "city ids");
  for (const country of allCountries) {
    assert.equal(
      continents.filter((continent) => continent.countries.includes(country)).length,
      1,
      country.id,
    );
    assert.match(country.code, /^[a-z]{2}$/, country.id);
    assert.ok(country.cities.length >= 1, `${country.id} has no city`);
  }
});

test("every city has coordinates on Earth and at least one official link", () => {
  for (const place of allPlaces) {
    assert.ok(place.lat >= -60 && place.lat <= 75, `${place.id} latitude`);
    assert.ok(place.lon >= -180 && place.lon <= 180, `${place.id} longitude`);
    assert.ok(place.site || place.unis.length > 0, `${place.id} has no official link`);
  }
});

test("every country links its government, visa rules and statistics, over https", () => {
  for (const country of allCountries) {
    for (const key of ["gov", "visa", "stats"]) {
      assert.ok(country.links[key]?.name, `${country.id} ${key}`);
    }
  }
  for (const link of allLinks) {
    assert.match(link.url, /^https:\/\/[^\s/]+\.[^\s/]+/, link.url);
    assert.ok(link.name.length > 2, link.url);
  }
});

test("the link checker opened every link in the data, and none is recorded as broken", () => {
  assert.match(linkStatus.checked, /^\d{4}-\d{2}-\d{2}$/);
  for (const link of allLinks) {
    assert.ok(
      ["ok", "blocked", "unreached"].includes(linkStatus.links[link.url]),
      `not checked or broken: ${link.url}`,
    );
  }
  // A link that stopped being used should leave the file, so it always matches the data.
  const used = new Set(allLinks.map((link) => link.url));
  for (const url of Object.keys(linkStatus.links))
    assert.ok(used.has(url), `unused in status: ${url}`);
});

test("each country has fetched numbers with a year and a sensible size", () => {
  assert.match(facts.fetched, /^\d{4}-\d{2}-\d{2}$/);
  for (const country of allCountries) {
    const f = facts.countries[country.code];
    assert.ok(f, `${country.id} has no facts`);
    assert.match(f.iso3, /^[A-Z]{3}$/, country.id);
    assert.ok(f.population.value > 10_000 && f.population.value < 2e9, `${country.id} population`);
    assert.ok(f.population.year >= 2020, `${country.id} population year ${f.population.year}`);
    assert.equal(f.currency.code, country.currency, `${country.id} currency matches ISO 4217`);
    for (const [name, max] of [
      ["bornAbroad", 100],
      ["unemployment", 60],
      ["youthUnemployment", 80],
      ["studentShare", 100],
    ]) {
      if (!f[name]) continue;
      assert.ok(
        f[name].value >= 0 && f[name].value <= max,
        `${country.id} ${name} ${f[name].value}`,
      );
      assert.ok(f[name].year >= 2015, `${country.id} ${name} year ${f[name].year}`);
    }
    if (f.prices)
      assert.ok(
        f.prices.value > 0.05 && f.prices.value < 3,
        `${country.id} prices ${f.prices.value}`,
      );
    if (f.students) assert.ok(f.students.value >= 100, `${country.id} students`);
  }
});

test("every country and every city without a guide has its own photo with a free licence and a credit", () => {
  const titles = new Set();
  const keys = [
    ...allCountries.map((country) => `countries/${country.id}`),
    ...allPlaces.filter((place) => !place.guide).map((place) => `cities/${place.id}`),
  ];
  for (const key of keys) {
    assert.ok(
      existsSync(new URL(`../public/destinations/${key}.webp`, import.meta.url)),
      `${key} has no file`,
    );
    const credit = photoCredits[key];
    assert.ok(credit, `${key} has no credit`);
    assert.match(credit.licence, FREE, `${key} licence ${credit.licence}`);
    assert.match(credit.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, key);
    assert.ok(credit.author && credit.author !== "Unknown author", `${key} author`);
    assert.ok(!titles.has(credit.title), `${key} reuses ${credit.title}`);
    titles.add(credit.title);
  }
  for (const key of Object.keys(photoCredits))
    assert.ok(keys.includes(key), `credit for nothing: ${key}`);
  // A city with a guide shows its guide cover, credited with the guides.
  for (const place of allPlaces.filter((p) => p.guide)) {
    assert.ok(guideCredits[place.guide], `${place.id} cover credit`);
    assert.ok(
      existsSync(new URL(`../public/cities/${place.guide}.webp`, import.meta.url)),
      place.guide,
    );
  }
});

test("every country has a page with its name, its numbers' sources, its official pages and its cities", () => {
  for (const country of allCountries) {
    const html = page(`destinations/${country.id}`);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `${country.id} h1`);
    assert.ok(html.includes(`>${country.name}</h1>`), `${country.id} title`);
    assert.ok(html.includes(`/destinations/countries/${country.id}.webp`), `${country.id} photo`);
    assert.ok(html.includes(`/flags/${country.code}.svg`), `${country.id} flag`);
    assert.ok(
      html.includes("data.worldbank.org/indicator/SP.POP.TOTL"),
      `${country.id} population source`,
    );
    assert.ok(
      html.includes(`?locations=${country.code.toUpperCase()}`),
      `${country.id} source is for this country`,
    );
    for (const link of Object.values(country.links)) {
      assert.ok(html.includes(`href="${link.url}"`), `${country.id} links ${link.url}`);
    }
    for (const city of country.cities) {
      assert.ok(html.includes(`id="${city.id}"`), `${country.id} anchor ${city.id}`);
      if (city.site) assert.ok(html.includes(`href="${city.site}"`), `${city.id} site`);
      for (const uni of city.unis)
        assert.ok(html.includes(`href="${uni.url}"`), `${city.id} ${uni.url}`);
      assert.ok(
        city.guide
          ? html.includes(`href="/city-guides/${city.guide}"`)
          : html.includes(`/destinations/cities/${city.id}.webp`),
        `${city.id} photo or guide`,
      );
    }
    // Not advice, and a date for the checks: the page says both.
    assert.match(
      html,
      /Opened \d{1,2} \w+ \d{4}|could not open this page/i,
      `${country.id} says when links were opened`,
    );
  }
});

test("the Destinations page links to every country page once", () => {
  const html = page("destinations");
  for (const country of allCountries) {
    const hrefs = html.split(`href="/destinations/${country.id}"`).length - 1;
    assert.equal(hrefs, 1, `${country.id}`);
    assert.ok(html.includes(`data-country="${country.id}"`), country.id);
  }
});
