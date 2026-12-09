/** Checks every link on the Resources page. Run: `pnpm check-links`. Exits 1 if any needs a look. */
import { writeFileSync } from "node:fs";
import { cities } from "../src/content/cities.ts";
import { countries } from "../src/content/guides/countries.ts";
import { sites } from "../src/content/resources.ts";
import { classify } from "./link-status.mjs";

/** Every outbound URL in the city guides. Michelin answers scripts with 202, which counts as ok. */
async function guideLinks() {
  const out = [];
  for (const kit of Object.values(countries)) {
    for (const e of [...kit.essentials, ...kit.careers]) out.push({ name: e.label, url: e.url });
    for (const r of kit.rules) out.push({ name: r.title, url: r.url });
  }
  for (const city of cities) {
    const guide = Object.values(await import(`../src/content/guides/${city.id}.ts`))[0];
    const add = (name, url) => url && out.push({ name: `${city.name}: ${name}`, url });
    for (const m of guide.transit.modes) add(m.name, m.url);
    for (const p of guide.transit.passes) add(p.name, p.url);
    for (const a of guide.transit.apps) add(a.label, a.url);
    const { michelin } = guide.food;
    add("Michelin", michelin?.url);
    add("Michelin starred", michelin?.starredUrl);
    add("Michelin Bib Gourmand", michelin?.bibUrl);
    for (const o of guide.community.offices) add(o.label, o.url);
    add("Meetup", guide.community.meetupUrl);
    for (const e of guide.essentials) add(e.label, e.url);
    const p = guide.profile;
    for (const fact of ["population", "rent", "climate", "salesTax", "incomeTax", "minWage"])
      add(p[fact].source, p[fact].url);
    for (const l of [...p.careers.employers, ...p.careers.boards, ...p.safety]) add(l.label, l.url);
    for (const r of p.rules) add(r.title, r.url);
    for (const n of p.news) add(n.label, n.url);
    for (const c of p.channels) add(`${c.owner} on ${c.platform}`, c.url);
  }
  return [...new Map(out.map((l) => [l.url, l])).values()];
}

const links = [
  ...sites.map((site) => ({ name: site.name, url: site.url })),
  ...cities.map((city) => ({ name: city.transit.name, url: city.transit.url })),
  ...(await guideLinks()),
];
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask(url, method) {
  const res = await fetch(url, {
    method,
    headers: { "user-agent": "slj-link-check" },
    signal: AbortSignal.timeout(10_000),
  });
  await res.body?.cancel();
  return { url, finalUrl: res.url, status: res.status };
}

async function check(url) {
  let result;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      result = await ask(url, "HEAD");
      if (result.status >= 400) result = await ask(url, "GET");
    } catch (error) {
      result = { url, error: error.name === "TimeoutError" ? "timeout" : "network" };
    }
    if (result.status !== undefined && result.status < 500) break;
    await pause(2000);
  }
  return { ...result, verdict: classify(result) };
}

const results = [];
const queue = [...links];
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let link; (link = queue.shift());) {
      results.push({ name: link.name, ...(await check(link.url)) });
    }
  }),
);
const bad = results.filter((r) => r.verdict === "broken" || r.verdict === "moved");
for (const r of results) console.log(r.verdict.padEnd(8), r.status ?? r.error, r.name, r.url);
const report = bad
  .map(
    (r) =>
      `- **${r.name}** (${r.verdict}, ${r.status ?? r.error}): ${r.url}${r.finalUrl && r.finalUrl !== r.url ? ` → ${r.finalUrl}` : ""}`,
  )
  .join("\n");
if (process.env.REPORT) writeFileSync(process.env.REPORT, report);
console.log(`${results.length} links, ${bad.length} to check`);
process.exitCode = bad.length > 0 ? 1 : 0;
