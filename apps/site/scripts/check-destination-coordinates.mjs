/**
 * Checks every city's pin against Wikipedia's own coordinates for the place. Run by hand after adding
 * or moving a city:
 *   node --experimental-strip-types scripts/check-destination-coordinates.mjs [--only=lyon,cork]
 * A pin more than 40 km from the article's coordinates is printed with both positions. Cities whose
 * article is ambiguous (set `wiki` in src/content/places/*.ts) or has no coordinates are listed too.
 * Wikipedia is asked politely: one request at a time, with the same user agent as the other scripts.
 */
import { allPlaces } from "../src/content/destinations.ts";

const AGENT = "slj-asset-fetch/1.0";
const LIMIT_KM = 40;
const only = process.argv
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const km = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

async function summary(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replaceAll(" ", "_"))}`;
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": AGENT },
        signal: AbortSignal.timeout(30_000),
      });
      if (res.status === 404) return null;
      if (res.status === 429 || res.status >= 500) {
        await pause(2000 + 1500 * attempt);
        continue;
      }
      return res.ok ? await res.json() : null;
    } catch {
      await pause(3000);
    }
  }
  return null;
}

let checked = 0;
const problems = [];
for (const place of allPlaces) {
  if (only && !only.includes(place.id)) continue;
  const page = await summary(place.wiki ?? place.name);
  checked++;
  if (!page || page.type === "disambiguation") {
    problems.push(
      `${place.id}: no usable article for "${place.wiki ?? place.name}" (set \`wiki\`)`,
    );
  } else if (!page.coordinates) {
    problems.push(`${place.id}: the article "${page.title}" has no coordinates`);
  } else {
    const away = km(place, page.coordinates);
    if (away > LIMIT_KM) {
      problems.push(
        `${place.id}: pin ${place.lat}, ${place.lon} is ${Math.round(away)} km from ${page.title} (${page.coordinates.lat.toFixed(2)}, ${page.coordinates.lon.toFixed(2)})`,
      );
    }
  }
  await pause(150);
}
console.log(`${checked} cities checked, ${problems.length} to look at`);
for (const line of problems) console.log("  ", line);
