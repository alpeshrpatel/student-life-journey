/**
 * Opens every official link on the Destinations pages and says what came back.
 * Run by hand: `node --experimental-strip-types scripts/check-destination-links.mjs [--only=country-id,...]`.
 * Writes `src/content/destination-link-status.json`: for each URL, `ok` (we opened it and it loaded),
 * `blocked` (the site answered but refuses automated requests: 403, 412, 429 ...) or `unreached` (no
 * answer at all: a timeout, a reset connection or a server error, which also happens when the machine
 * running the check has a limited network). The page tells people to open `blocked` and `unreached`
 * links themselves. A link that is broken (404 ...), moved to another site or answers with a "not found"
 * page is printed and left out of the file: fix or remove it in `src/content/places/*.ts`. Never changes
 * a User-Agent to get past a wall. Links no longer in the data are dropped from the file.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { allCountries } from "../src/content/destinations.ts";
import { classify } from "./link-status.mjs";

const STATUS = new URL("../src/content/destination-link-status.json", import.meta.url);
const only = process.argv
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",");
/** --missing: ask again only for links the last run did not accept, one or two at a time (kinder to slow sites). */
const missing = process.argv.includes("--missing");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Every URL on the pages, with a name to print. */
export function destinationLinks() {
  const out = [];
  for (const c of only ? allCountries.filter((x) => only.includes(x.id)) : allCountries) {
    for (const [key, l] of Object.entries(c.links))
      out.push({ name: `${c.name}: ${key} (${l.name})`, url: l.url });
    for (const place of c.cities) {
      if (place.site) out.push({ name: `${place.name}: city site`, url: place.site });
      for (const u of place.unis) out.push({ name: `${place.name}: ${u.name}`, url: u.url });
    }
  }
  return [...new Map(out.map((l) => [l.url, l])).values()];
}

const SOFT_404 =
  /\b(404|not found|page not found|nicht gefunden|introuvable|no encontrad|error)\b/i;

async function ask(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "slj-link-check", "accept-language": "en" },
    signal: AbortSignal.timeout(20_000),
    redirect: "follow",
  });
  const html = res.ok ? (await res.text()).slice(0, 200_000) : "";
  await res.body?.cancel().catch(() => {});
  const title = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return { url, finalUrl: res.url, status: res.status, title };
}

async function check(url) {
  let result;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      result = await ask(url);
    } catch (error) {
      result = {
        url,
        error: error.name === "TimeoutError" ? "timeout" : "network",
        detail: String(error.cause?.code ?? error.message),
      };
    }
    if (result.status !== undefined && result.status < 500 && result.status !== 429) break;
    await pause((missing ? 6000 : 2500) * (attempt + 1));
  }
  let verdict = classify(result);
  if (verdict === "ok" && SOFT_404.test(result.title)) verdict = "soft404";
  // Not answering is not the same as being gone: a server error, a reset or a timeout is `unreached`.
  if (verdict !== "ok" && (result.status === undefined || result.status >= 500))
    verdict = "unreached";
  // 405, 412 and 418 are how some firewalls say "no robots", and a redirect that never lands
  // (3xx after following) is a site we cannot judge from here.
  if (
    verdict === "broken" &&
    ([405, 412, 418, 451].includes(result.status) || (result.status >= 300 && result.status < 400))
  )
    verdict = "unknown";
  return { ...result, verdict };
}

let previous = {};
try {
  previous = JSON.parse(readFileSync(STATUS, "utf8")).links;
} catch {
  /* first run */
}
const links = destinationLinks().filter((l) => !missing || !(l.url in previous));
const results = [];
const queue = [...links];
await Promise.all(
  Array.from({ length: missing ? 2 : 10 }, async () => {
    for (let link; (link = queue.shift());)
      results.push({ name: link.name, ...(await check(link.url)) });
  }),
);

const links2 = only || missing ? { ...previous } : {};
for (const r of results) {
  if (r.verdict === "ok") links2[r.url] = "ok";
  else if (r.verdict === "unknown") links2[r.url] = "blocked";
  else if (r.verdict === "unreached") links2[r.url] = "unreached";
  else delete links2[r.url];
}
// Drop links that are no longer in the data, so the file always matches it.
const inData = new Set(
  allCountries.flatMap((c) => [
    ...Object.values(c.links).map((l) => l.url),
    ...c.cities.flatMap((p) => [...(p.site ? [p.site] : []), ...p.unis.map((u) => u.url)]),
  ]),
);
for (const url of Object.keys(links2)) if (!inData.has(url)) delete links2[url];
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  STATUS,
  `${JSON.stringify({ checked: today, links: Object.fromEntries(Object.entries(links2).sort()) }, null, 2)}\n`,
);

const counts = {};
for (const r of results) counts[r.verdict] = (counts[r.verdict] ?? 0) + 1;
for (const r of results.sort((a, b) => a.verdict.localeCompare(b.verdict))) {
  if (r.verdict === "ok") continue;
  console.log(
    `${r.verdict.padEnd(8)} ${String(r.status ?? r.error).padEnd(7)} ${r.name} | ${r.url}${r.finalUrl && r.finalUrl !== r.url ? ` -> ${r.finalUrl}` : ""}${r.verdict === "soft404" ? ` | title: ${r.title}` : ""}`,
  );
}
console.log(`${results.length} links:`, counts);
