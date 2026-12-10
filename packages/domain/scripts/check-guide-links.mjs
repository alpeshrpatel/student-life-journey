/**
 * Opens every link in the move guides and prints its HTTP status, run by hand:
 * `node packages/domain/scripts/check-guide-links.mjs`. A link that does not answer 2xx or 3xx
 * must get `checkedAt: null` (or a new URL) before it ships. Some government sites block scripts
 * (403); open those in a browser and set `checkedAt` only if the page says what the card claims.
 */
import { readFileSync } from "node:fs";

const FILES = ["visa-guide.ts", "housing-sites.ts", "rule-changes.ts", "official-links.ts"];
const urls = new Set();
for (const file of FILES) {
  const text = readFileSync(new URL(`../src/content/${file}`, import.meta.url), "utf8");
  for (const match of text.matchAll(/"(https:\/\/[^"\s]+)"/g)) urls.add(match[1]);
}

const AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
let bad = 0;
for (const url of urls) {
  let status;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": AGENT, accept: "text/html,application/pdf" },
      signal: AbortSignal.timeout(20_000),
    });
    status = res.status;
  } catch (error) {
    status = `ERR ${error.cause?.code ?? error.name}`;
  }
  const ok = typeof status === "number" && status < 400;
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "BAD"} ${String(status).padEnd(4)} ${url}`);
}
console.log(`${urls.size} links, ${bad} need a look`);
