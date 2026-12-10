/**
 * Photos for the Destinations pages: one for every country and every city that has no city guide
 * (a guide city keeps its guide cover). Run by hand:
 *   node --experimental-strip-types scripts/fetch-destination-photos.mjs [--only=cities/lyon,countries/japan] [--redo]
 *   node --experimental-strip-types scripts/fetch-destination-photos.mjs --credits   (re-read every credit)
 *   node --experimental-strip-types scripts/fetch-destination-photos.mjs --candidates="Tallinn Old Town"
 * Hard rule (CLAUDE.md, Images): real photos from Wikimedia Commons under CC0, public domain, CC BY
 * or CC BY-SA, committed (the site loads nothing from another host), with a visible credit. The
 * results are credited in src/content/destination-photo-credits.json. A place that already has a
 * file and a credit is skipped unless --redo or --only names it.
 *
 * How a photo is chosen: the lead picture of the place's Wikipedia article (people curate it), if
 * it is on Commons, free to use and a wide photo; otherwise the best match of a Commons search.
 * Look at every picture before you commit it (make a contact sheet with scripts/contact-sheet.mjs):
 * if one does not show the place, set `wiki` or `shot` (cities) or `view` (countries) in
 * src/content/places/*.ts and fetch it again with --only. A `shot` (or `view`) that is a Commons search
 * skips the article's picture; one that starts with "File:" pins that exact file. --candidates lists
 * what a search finds, with small pictures in /tmp/candidates to look at before pinning one.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { allCountries } from "../src/content/destinations.ts";

const AGENT = "slj-asset-fetch/1.0";
const at = (path) => new URL(`../${path}`, import.meta.url);
const CREDITS = at("src/content/destination-photo-credits.json");
const FREE = /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i;
const BAD =
  /\b(map|logo|flag|diagram|poster|stamp|seal|plan|schematic|timetable|sign|route|montage|collage|coat of arms|panorama of|aerial photo of|painting|drawing|engraving|etching|lithograph|sketch|postcard|illustration|interior|inside|exhibit|portrait|album)\b|\(bw\)|night|crop\b|btv1b/i;
const plain = (v) =>
  (v ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The name for a credit line from Commons' free-text "Artist" field: the first author only, with no
 * file names, links or "derivative work" tails. The full authorship stays on the file page we link.
 */
export function tidyAuthor(raw) {
  const name = plain(raw)
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\.mw-parser-output.*$/s, "")
    .replace(/\bFile:[^:;]*?\.(?:jpe?g|png|tiff?|webp|gif)\s*:?/gi, "")
    .replace(/^\S+\.(?:jpe?g|png|tiff?|webp|gif):\s*/i, "")
    .replace(/^(?:this )?photo(?:graph)? (?:was )?taken by\s+/i, "")
    .split(
      /;|\s(?:derivative work|modified by|edited by|cropped by|retouched by|restored by)\b|\s[-/|·]\s|\(talk\)|\(original|\.\s+(?=(?:feel free|please|i would|nz\b|if you|all rights)\b)/i,
    )[0]
    .replace(/^(?:photo(?:graph)? by|by|©|copyright)\s*/i, "")
    .replace(/\s+from\s+[A-Z][^.]*$/, "")
    .replace(/^[\s,:.-]+|[\s,:.-]+$/g, "");
  return !name || /^(own work|unknown|anonymous|n\/a|\?)/i.test(name) ? "Unknown author" : name;
}
const only = process.argv
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",");
const redo = process.argv.includes("--redo");

async function get(url, { json = true } = {}) {
  for (let attempt = 0; attempt < 12; attempt++) {
    let res;
    try {
      res = await fetch(url, {
        headers: { "user-agent": AGENT },
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      await pause(3000);
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      await pause((Number(res.headers.get("retry-after")) || 2) * 1000 + 1500 * attempt);
      continue;
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return json ? res.json() : Buffer.from(await res.arrayBuffer());
  }
  throw new Error(`rate limited: ${url}`);
}

const commons = (params) => {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.search = new URLSearchParams({ action: "query", format: "json", ...params });
  return api;
};
const INFO = { prop: "imageinfo", iiprop: "url|size|extmetadata|mime", iiurlwidth: "1280" };

function acceptable(page, used) {
  const info = page.imageinfo?.[0];
  if (!info || used.has(page.title)) return false;
  const ratio = info.width / info.height;
  return (
    !BAD.test(page.title) &&
    info.width >= 1400 &&
    ratio > 1.25 &&
    ratio < 2.3 &&
    info.mime === "image/jpeg" &&
    FREE.test(plain(info.extmetadata?.LicenseShortName?.value))
  );
}

// Everything that needs a photo.
const jobs = [];
for (const c of allCountries) {
  jobs.push({
    key: `countries/${c.id}`,
    wiki: c.view,
    search: c.view,
    exact: c.view.startsWith("File:"),
  });
  for (const place of c.cities) {
    if (place.guide) continue;
    jobs.push({
      key: `cities/${place.id}`,
      wiki: place.wiki ?? place.name,
      search: place.shot ?? `${place.name} ${c.name} skyline`,
      force: Boolean(place.shot),
      exact: place.shot?.startsWith("File:") ?? false,
    });
  }
}

const credits = existsSync(CREDITS) ? JSON.parse(readFileSync(CREDITS, "utf8")) : {};
const used = new Set(Object.values(credits).map((c) => `File:${c.title}`));
for (const file of ["src/content/photo-credits.json", "src/content/guides/photo-credits.json"]) {
  for (const c of Object.values(JSON.parse(readFileSync(at(file), "utf8"))))
    used.add(`File:${c.title}`);
}

const candidates = process.argv.find((a) => a.startsWith("--candidates="))?.slice(13);
if (candidates) {
  // What a Commons search finds, best first, with small pictures to look at (scripts/contact-sheet.mjs).
  mkdirSync("/tmp/candidates", { recursive: true });
  const res = await get(
    commons({
      generator: "search",
      gsrnamespace: "6",
      gsrlimit: "16",
      gsrsearch: `${candidates} filetype:bitmap`,
      ...INFO,
      iiurlwidth: "480",
    }),
  );
  const found = Object.values(res?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
  let n = 0;
  for (const page of found) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    n++;
    const good = acceptable(page, new Set());
    console.log(
      `${String(n).padStart(2)} ${good ? "ok" : "--"} ${page.title} | ${tidyAuthor(info.extmetadata?.Artist?.value)} | ${plain(info.extmetadata?.LicenseShortName?.value)} | ${info.width}x${info.height}`,
    );
    if (good)
      writeFileSync(
        `/tmp/candidates/${String(n).padStart(2, "0")}.jpg`,
        await get(info.thumburl, { json: false }),
      );
    await pause(400);
  }
  process.exit(0);
}

if (process.argv.includes("--credits")) {
  // Re-read the author and licence of every credited file from Commons (40 files a call).
  const keys = Object.keys(credits);
  for (let i = 0; i < keys.length; i += 40) {
    const batch = keys.slice(i, i + 40);
    const res = await get(
      commons({
        titles: batch.map((k) => `File:${credits[k].title}`).join("|"),
        prop: "imageinfo",
        iiprop: "url|extmetadata",
      }),
    );
    const byTitle = new Map(
      Object.values(res.query.pages).map((page) => [page.title, page.imageinfo?.[0]]),
    );
    for (const key of batch) {
      const info = byTitle.get(`File:${credits[key].title}`);
      if (!info) {
        console.log("MISSING", key, credits[key].title);
        continue;
      }
      credits[key] = {
        ...credits[key],
        author: tidyAuthor(info.extmetadata.Artist?.value),
        licence: plain(info.extmetadata.LicenseShortName.value),
        source: info.descriptionurl,
      };
    }
    await pause(600);
  }
  writeFileSync(CREDITS, `${JSON.stringify(sortKeys(credits), null, 2)}\n`);
  for (const [key, c] of Object.entries(credits)) {
    if (c.author.length > 40 || /unknown/i.test(c.author) || !FREE.test(c.licence))
      console.log("CHECK  ", key, "|", c.author, "|", c.licence);
  }
  console.log(`${keys.length} credits re-read`);
  process.exit(0);
}

const todo = jobs.filter((j) =>
  only
    ? only.includes(j.key)
    : redo || !credits[j.key] || !existsSync(at(`public/destinations/${j.key}.webp`)),
);
console.log(`${todo.length} of ${jobs.length} photos to fetch`);
for (const dir of ["countries", "cities"])
  mkdirSync(at(`public/destinations/${dir}`), { recursive: true });

/** The Commons file name behind a Wikipedia picture URL, or undefined when it is not on Commons. */
const commonsTitle = (src) => {
  // The REST API adds "?utm_source=..." to picture URLs: the file name ends before it.
  const m = /\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?]+)/.exec(src ?? "");
  return m ? `File:${decodeURIComponent(m[1]).replaceAll("_", " ")}` : undefined;
};

/** The article's lead picture, as a Commons page with its info (or undefined). */
async function lead(job) {
  const summary = await get(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(job.wiki.replaceAll(" ", "_"))}`,
  );
  if (!summary || summary.type === "disambiguation")
    return { problem: summary ? "disambiguation" : "no article" };
  const title = commonsTitle(summary.originalimage?.source);
  if (!title) return { problem: "no lead picture on Commons" };
  const res = await get(commons({ titles: title, ...INFO }));
  const page = Object.values(res.query?.pages ?? {})[0];
  return page && acceptable(page, used) ? { page } : { problem: `lead picture unusable: ${title}` };
}

/** A file named exactly in places/*.ts (`shot: "File:Name.jpg"`). */
async function exact(job) {
  const res = await get(commons({ titles: job.search, ...INFO }));
  const page = Object.values(res.query?.pages ?? {})[0];
  return page?.imageinfo && acceptable(page, used)
    ? { page }
    : { problem: `file unusable: ${job.search}` };
}

/** The best acceptable result of a Commons search. */
async function search(job) {
  for (const q of [job.search, job.wiki]) {
    const res = await get(
      commons({
        generator: "search",
        gsrnamespace: "6",
        gsrlimit: "30",
        gsrsearch: `${q} filetype:bitmap`,
        ...INFO,
      }),
    );
    const pages = Object.values(res?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
    const page = pages.find((p) => acceptable(p, used));
    if (page) return { page };
  }
  return { problem: "nothing acceptable in search" };
}

const problems = [];
for (const job of todo) {
  let found = job.exact ? await exact(job) : job.force ? {} : await lead(job);
  let how = job.exact ? "file" : job.force ? "search" : "lead";
  if (!found.page && !job.exact) {
    const lost = found.problem;
    found = await search(job);
    how = job.force ? "search" : `search (lead: ${lost})`;
  }
  if (!found.page) {
    problems.push(`${job.key}: ${found.problem}`);
    console.log("NONE ", job.key, found.problem);
    continue;
  }
  const info = found.page.imageinfo[0];
  const raw = await get(info.thumburl, { json: false });
  await sharp(raw)
    .resize(960, 640, { fit: "cover", position: sharp.strategy.attention })
    .webp({ quality: 70 })
    .toFile(at(`public/destinations/${job.key}.webp`).pathname);
  used.add(found.page.title);
  credits[job.key] = {
    title: found.page.title.replace(/^File:/, ""),
    author: tidyAuthor(info.extmetadata.Artist?.value),
    licence: plain(info.extmetadata.LicenseShortName.value),
    source: info.descriptionurl,
  };
  console.log(
    "PHOTO",
    job.key.padEnd(28),
    credits[job.key].licence.padEnd(12),
    how,
    "|",
    credits[job.key].title.slice(0, 70),
  );
  writeFileSync(CREDITS, `${JSON.stringify(sortKeys(credits), null, 2)}\n`);
  await pause(600);
}
function sortKeys(o) {
  return Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
}
console.log(`\n${problems.length} without a photo`);
for (const p of problems) console.log("  ", p);
