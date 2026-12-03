/** Checks every link on the Resources page. Run: `pnpm check-links`. Exits 1 if any needs a look. */
import { writeFileSync } from "node:fs";
import { cities } from "../src/content/cities.ts";
import { sites } from "../src/content/resources.ts";
import { classify } from "./link-status.mjs";

const links = [
  ...sites.map((site) => ({ name: site.name, url: site.url })),
  ...cities.map((city) => ({ name: city.transit.name, url: city.transit.url })),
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
