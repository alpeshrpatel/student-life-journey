// Checks the site's frame and its pages: navigation, Home, Destinations, City guides and Pricing.
// See docs/plan/site/WEBSITE_PLAN.md. Run after `astro build`.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { catalog } from "../src/content/feature-catalog.ts";
import { cities } from "../src/content/cities.ts";
import {
  allCountries,
  allPlaces,
  continents,
  flights,
  popular,
} from "../src/content/destinations.ts";
import { arc } from "../src/lib/arc.ts";
import { continentOf, dotsByContinent, readDots } from "../src/lib/continents.ts";
import { home as homeWords, nav, site } from "../src/content/site.ts";
import { features } from "../src/content/landing.ts";
import { stage } from "../src/content/hero.ts";
import { worldDots, worldGrid } from "../src/content/world-dots.ts";

const dist = new URL("../dist/", import.meta.url);
const read = (name) => readFileSync(new URL(name, dist), "utf8");

const PAGES = {
  "/": "index.html",
  "/how-it-works": "how-it-works/index.html",
  "/destinations": "destinations/index.html",
  "/city-guides": "city-guides/index.html",
  "/pricing": "pricing/index.html",
  "/resources": "resources/index.html",
};

/** Visible text: no head, styles, scripts, SVG or tags. */
const textOf = (html) =>
  html
    .replace(/<head>[\s\S]*<\/head>/, "")
    .replace(/<(style|svg|script)[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\s+/g, " ");

const linksOf = (html) =>
  [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((match) => ({
    attrs: match[1],
    href: match[1].match(/href="([^"]*)"/)?.[1] ?? "",
    label: match[2].replace(/<[^>]+>/g, "").trim(),
  }));

test("every page has the navigation in order, marks its own link, and has the My plan button", () => {
  for (const [path, file] of Object.entries(PAGES)) {
    const html = read(file);
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "";
    const links = linksOf(header);
    // Two copies: the bar on wide screens and the menu on narrow ones.
    const labels = links
      .map((link) => link.label)
      .filter((label) => nav.some((n) => n.label === label));
    assert.deepEqual(labels, [...nav.map((n) => n.label), ...nav.map((n) => n.label)], path);
    const current = links.filter((link) => link.attrs.includes('aria-current="page"'));
    const expected = nav.some((n) => n.href === path) ? 2 : 0;
    assert.equal(current.length, expected, `${path}: links marked as current`);
    for (const link of current) assert.equal(link.href, path, path);
    const plan = links.find((link) => link.label === site.myPlan);
    assert.match(plan?.href ?? "", /^https?:\/\/[^/]+\/signin$/, path);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `${path}: one h1`);
  }
});

test("a city guide marks City guides as the current section", () => {
  const header = read("city-guides/boston/index.html").match(/<header[\s\S]*?<\/header>/)[0];
  const current = linksOf(header).filter((link) => link.attrs.includes('aria-current="page"'));
  assert.deepEqual([...new Set(current.map((link) => link.href))], ["/city-guides"]);
});

test("Home lists every feature; ready ones link and show a credited photo, the rest sit under Coming soon", () => {
  const html = read("index.html");
  const soonPanel = html.match(/<li[^>]*class="soon"[\s\S]*?<\/ul>[\s\S]*?<\/li>/)?.[0] ?? "";
  assert.match(textOf(soonPanel), /Coming soon/);
  assert.match(soonPanel, /<img[^>]*src="\/guides\/[^"]+\.webp"/, "the soon panel has a photo");
  for (const feature of catalog) {
    const card = html.match(new RegExp(`<li[^>]*id="feature-${feature.id}"[\\s\\S]*?</li>`))?.[0];
    assert.ok(card, feature.id);
    if (feature.status === "live") {
      assert.match(card, /<a\b/, `${feature.id}: links`);
      assert.match(textOf(card), /Ready/, feature.id);
      assert.ok(feature.photo, `${feature.id}: has a photo`);
      assert.ok(
        existsSync(new URL(`../public/${feature.photo}.webp`, import.meta.url)),
        feature.id,
      );
      assert.ok(card.includes(`src="/${feature.photo}.webp"`), feature.id);
      assert.match(
        card,
        /href="https:\/\/commons\.wikimedia\.org\/[^"]+"[^>]*>\s*Photo: /,
        `${feature.id}: credit`,
      );
      // No screenshots: what the feature shows is live text over the photo.
      assert.doesNotMatch(card, /\/features\//, feature.id);
    } else {
      assert.doesNotMatch(card, /<a\b/, `${feature.id}: no link`);
      assert.equal(feature.href, undefined, feature.id);
      assert.ok(
        soonPanel.includes(`id="feature-${feature.id}"`),
        `${feature.id} is under Coming soon`,
      );
    }
  }
});

test("Home's pin-to-porch section: headline and button are real text, the animation is decorative and credited", () => {
  const html = read("index.html");
  const hero = html.match(/<section class="home-hero"[\s\S]*?<\/section>/)?.[0] ?? "";
  // The flight card opens the page and has the h1 (founder, 2026-12-09); this section comes next.
  const h2 = hero.match(/<h2[\s\S]*?<\/h2>/)?.[0] ?? "";
  assert.equal(textOf(h2).trim(), homeWords.title.join(" "));
  const cta = linksOf(hero).find((link) => link.label === homeWords.primary);
  assert.match(cta?.href ?? "", /^https?:\/\/[^/]+\/signin$/);
  assert.match(hero, /<div class="p2p__stage" aria-hidden="true">/);
  assert.match(hero, /<button type="button" class="p2p__pause"/);
  // The server sends the still frame: the door open on Boston, and nothing hidden is sent.
  assert.match(hero, /<img src="\/cities\/boston\.webp"/);
  assert.doesNotMatch(hero, /p2p__tower/, "the city is added in the browser");
  for (const id of [...stage.photos.windows, stage.photos.door]) {
    assert.ok(existsSync(new URL(`../public/cities/${id}.webp`, import.meta.url)), id);
  }
  const credits = linksOf(hero).filter((link) => /commons\.wikimedia\.org/.test(link.href));
  assert.equal(credits.length, stage.photos.windows.length + 1, "a credit for each photo");
  // The page loads one script of its own, as a module.
  assert.match(html, /<script type="module" src="\/_astro\/[^"]+\.js"><\/script>/);
});

test("Home's move-plan card shows every example route with its photo, says Example, and can be paused", () => {
  const html = read("index.html");
  const section = html.match(/<section class="plan"[\s\S]*?<\/section>/)?.[0] ?? "";
  const pass = section.match(/<div[^>]*class="pass"[\s\S]*?<\/ul>\s*<\/div>/)?.[0] ?? "";
  assert.match(textOf(pass), new RegExp(homeWords.pass.example));
  // The founder remembers it as "DEL to New York": that route comes first, in the still picture.
  assert.equal(homeWords.pass.routes[0].from.code, "DEL");
  assert.equal(homeWords.pass.routes[0].to.city, "New York");
  const credits = linksOf(section).filter((link) => /commons\.wikimedia\.org/.test(link.href));
  for (const route of homeWords.pass.routes) {
    for (const end of [route.from, route.to]) {
      assert.ok(existsSync(new URL(`../public/flags/${end.flag}.svg`, import.meta.url)), end.flag);
      assert.ok(pass.includes(`/flags/${end.flag}.svg`), end.flag);
    }
    assert.ok(textOf(pass).includes(route.budget), route.budget);
    // Every destination shows its photo, credited beside the card (CLAUDE.md, Images).
    const photo = `/cities/${route.to.photo}.webp`;
    assert.ok(existsSync(new URL(`../public${photo}`, import.meta.url)), photo);
    assert.ok(pass.includes(`src="${photo}"`), photo);
    assert.ok(
      credits.some((link) => link.label.startsWith(route.to.city)),
      route.to.city,
    );
  }
  assert.match(section, /<input[^>]*id="pass-pause"/);
  assert.match(section, /<label[^>]*for="pass-pause"/);
  // It opens Home: the page's h1, and the first section in <main>.
  assert.match(section, /<h1 id="plan-title">/);
  assert.ok(html.indexOf('<section class="plan"') < html.indexOf('<section class="home-hero"'));
});

test("popular destinations open onboarding with the country filled in, each with its flag", () => {
  const html = read("index.html");
  for (const id of popular) {
    const country = allCountries.find((c) => c.id === id);
    assert.ok(country, id);
    const href = linksOf(html).find((link) => link.label.startsWith(country.name))?.href ?? "";
    const to = new URL(href.replace(/&amp;/g, "&")).searchParams.get("to");
    assert.equal(to, country.name, id);
    assert.ok(html.includes(`/flags/${country.code}.svg`), id);
    // Every card shows the country's photo (CLAUDE.md, Images).
    assert.ok(html.includes(`src="/destinations/countries/${id}.webp"`), `${id} photo`);
  }
});

test("every country on the map has a flag file", () => {
  for (const country of allCountries) {
    assert.ok(
      existsSync(new URL(`../public/flags/${country.code}.svg`, import.meta.url)),
      country.code,
    );
  }
});
test("Home stays light: the map's land is a separate file, not path data in the page", () => {
  const html = read("index.html");
  assert.ok(!html.includes("world-map__land"));
  assert.ok(!html.includes('data-slot="opening-animation"'));
  assert.ok(existsSync(new URL("world-dots.svg", dist)));
  assert.match(read("world-dots.svg"), /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
});

test("destinations: ids are unique, guides point at real guide pages, every guide city is on the map", () => {
  const ids = allPlaces.map((place) => place.id);
  assert.equal(new Set(ids).size, ids.length, "city ids are unique");
  assert.equal(new Set(continents.map((c) => c.id)).size, continents.length);
  const guideIds = new Set(cities.map((city) => city.id));
  for (const place of allPlaces.filter((p) => p.guide)) {
    assert.ok(guideIds.has(place.guide), `${place.id}: no city ${place.guide}`);
    assert.ok(existsSync(new URL(`city-guides/${place.guide}/index.html`, dist)), place.guide);
  }
  for (const city of cities) {
    assert.ok(
      allPlaces.some((place) => place.guide === city.id),
      `${city.id} is not on the map`,
    );
  }
});

test("the catalog agrees with the feature flags How it works uses", () => {
  const status = (id) => catalog.find((feature) => feature.id === id)?.status;
  assert.equal(status("housing-cost"), features.housing ? "live" : "soon");
  assert.equal(status("plan-phases"), features.plan ? "live" : "soon");
});

test("every pin lands inside the map", () => {
  for (const place of allPlaces) {
    // Same sum as src/lib/map.ts toGrid.
    const x = (place.lon + 180) / worldGrid.step - 0.5;
    const y = (worldGrid.north - place.lat) / worldGrid.step;
    assert.ok(x >= 0 && x <= worldGrid.width, `${place.id} x ${x}`);
    assert.ok(y >= 0 && y <= worldGrid.height, `${place.id} y ${y}`);
  }
});

test("the map's land splits into its continents, every dot once, and each city sits on its own", () => {
  const parts = dotsByContinent(worldDots, worldGrid);
  assert.deepEqual(Object.keys(parts).sort(), continents.map((c) => c.id).sort());
  const split = Object.values(parts).flatMap(readDots).map(String).sort();
  assert.deepEqual(split, readDots(worldDots).map(String).sort());
  for (const place of allPlaces) {
    assert.equal(continentOf(place.lat, place.lon), place.continent, place.id);
  }
  // The edges people would notice: Greenland, Iceland, Sinai's neighbours, Madagascar, New Guinea,
  // Malta, Cyprus and the islands of the western Indian Ocean.
  assert.equal(continentOf(72, -40), "north-america");
  assert.equal(continentOf(65, -18), "europe");
  assert.equal(continentOf(24, 45), "asia");
  assert.equal(continentOf(26, 30), "africa");
  assert.equal(continentOf(-19, 46), "africa");
  assert.equal(continentOf(-6, 145), "oceania");
  assert.equal(continentOf(35.9, 14.5), "europe");
  assert.equal(continentOf(34.7, 33), "europe");
  assert.equal(continentOf(-20.2, 57.5), "africa");
});

test("a flight arc starts and ends on its cities and bows upwards", () => {
  for (const flight of flights) {
    const [from, to] = [flight.from, flight.to].map((id) => allPlaces.find((p) => p.id === id));
    assert.ok(from && to, `${flight.from} → ${flight.to}`);
    assert.ok(to.guide, `${flight.to} has a guide to land on`);
  }
  const a = { x: 10, y: 20 };
  const b = { x: 50, y: 20 };
  const route = arc(a, b);
  const at = (deg) => ({
    x: route.cx + route.r * Math.cos((deg * Math.PI) / 180),
    y: route.cy + route.r * Math.sin((deg * Math.PI) / 180),
  });
  for (const [point, end] of [
    [at(route.a0), a],
    [at(route.a1), b],
  ]) {
    assert.ok(Math.abs(point.x - end.x) < 0.05 && Math.abs(point.y - end.y) < 0.05);
  }
  assert.ok(at((route.a0 + route.a1) / 2).y < 20, "the middle of the arc is above the cities");
  assert.equal(arc(b, a).turn, -route.turn);
});

test("the Destinations page lists each continent once, with a switch and a pin for every city", () => {
  const html = read("destinations/index.html");
  for (const continent of continents) {
    assert.equal(html.split(`id="show-${continent.id}"`).length - 1, 1, continent.id);
    assert.equal(html.split(`id="${continent.id}"`).length - 1, 1, continent.id);
  }
  for (const place of allPlaces) {
    assert.ok(html.includes(`data-place="${place.id}"`), `pin for ${place.id}`);
    assert.ok(html.includes(`data-city="${place.id}"`), `list entry for ${place.id}`);
  }
  // A city with a guide opens it; one without opens its place on its country page. The pin on the
  // map leads to the same place as the city's entry in the list.
  for (const place of allPlaces) {
    const entry = html.match(new RegExp(`<li[^>]*data-city="${place.id}"[\\s\\S]*?</li>`))[0];
    const href = (entry.match(/href="([^"]*)"/)?.[1] ?? "").replace(/&amp;/g, "&");
    const want = place.guide
      ? `/city-guides/${place.guide}`
      : `/destinations/${place.countryId}#${place.id}`;
    assert.equal(href, want, place.id);
    const pin = html.match(new RegExp(`<g[^>]*data-place="${place.id}"[^>]*>`))[0];
    assert.ok(pin.includes(`data-href="${want}"`), `pin href for ${place.id}`);
    // The hover card shows the city's photo and who to credit for it.
    const photo = pin.match(/data-photo="([^"]*)"/)?.[1];
    assert.ok(
      photo && existsSync(new URL(`../public${photo}`, import.meta.url)),
      `pin photo for ${place.id}`,
    );
    assert.match(pin, /data-credit="Photo: [^"]+"/, `pin credit for ${place.id}`);
  }
  // One shared card, a hint only the script reveals, and a badge for each continent.
  assert.equal(html.split('class="map-card"').length - 1, 1);
  assert.equal(html.split('class="map-badge"').length - 1, continents.length);
  assert.match(html, /<p class="map-hint"[^>]*\bhidden\b/);
  for (const flight of flights)
    assert.ok(html.includes(`data-route="${flight.from}-${flight.to}"`));
});

test("each city guide names its transit and links to its city on the Resources page", () => {
  for (const city of cities) {
    const html = read(`city-guides/${city.id}/index.html`);
    const text = textOf(html);
    assert.ok(text.includes(city.transit.name), city.id);
    assert.ok(html.includes(`href="/resources?city=${city.id}#cities-title"`), city.id);
    const plan = linksOf(html).find((link) => link.label === "Plan my move here");
    const to = new URL(plan.href.replace(/&amp;/g, "&")).searchParams.get("to");
    assert.equal(to, city.place, city.id);
    // The costs slot is filled now (the Money chapter), so nothing on a guide is "coming soon".
    assert.equal(text.split("Coming soon").length - 1, 0, `${city.id}: no reserved sections left`);
  }
});

test("Pricing says free and lists the ready features apart from those still coming", () => {
  const text = textOf(read("pricing/index.html"));
  assert.match(text, /\$0/);
  for (const feature of catalog) assert.ok(text.includes(feature.title), feature.id);
  assert.doesNotMatch(text, /\$\d*[1-9]/, "no other price");
});

test("no page makes a forbidden claim", () => {
  const pages = Object.values(PAGES).filter((file) => !file.startsWith("resources"));
  for (const file of [...pages, "city-guides/boston/index.html"]) {
    const text = textOf(read(file));
    for (const phrase of [
      /guaranteed/i,
      /verified listings/i,
      /find you an apartment/i,
      /AI knows best/i,
      /testimonial/i,
      /\d[\d,]*\+? (students|users|movers)/i,
      /offline/i,
    ]) {
      assert.doesNotMatch(text, phrase, file);
    }
  }
});
