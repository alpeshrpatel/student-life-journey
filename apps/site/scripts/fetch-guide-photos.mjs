/**
 * Photos for the city guides, run by hand: `node scripts/fetch-guide-photos.mjs [city-id ...]`.
 * Every card in a guide gets a photo (hard rule, CLAUDE.md "Images"). Photos come from Wikimedia
 * Commons only, under CC0, public domain, CC BY or CC BY-SA. Results are committed, so the site
 * never loads anything from another host. Credits go to src/content/guides/photo-credits.json;
 * a card with no credit entry shows no photo and fails test/guides.test.mjs.
 * Slots come from `photoSlots()` in src/content/guides/photo-slots.ts.
 * Re-run for one city after changing a `photoQuery`; delete its entry in the credits to refetch.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { cities } from "../src/content/cities.ts";
import { photoSlots } from "../src/content/guides/photo-slots.ts";

const AGENT = "slj-asset-fetch/1.0";
const at = (path) => new URL(`../${path}`, import.meta.url);
const CREDITS = at("src/content/guides/photo-credits.json");
const FREE = /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i;
const BAD =
  /\b(map|logo|flag|diagram|poster|stamp|seal|plan|schematic|timetable|sign|route)\b|\(bw\)|night/i;
const plain = (v) =>
  (v ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, {
      headers: { "user-agent": AGENT },
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 429 || res.status >= 500) {
      await pause(Number(res.headers.get("retry-after") ?? 0) * 1000 || 4000 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`${res.status}`);
    return res;
  }
  throw new Error("rate limited");
}

function acceptable(page, used) {
  const info = page.imageinfo?.[0];
  if (!info || used.has(page.title)) return false;
  const ratio = info.width / info.height;
  return (
    !BAD.test(page.title) &&
    info.width >= 1200 &&
    ratio > 1.2 &&
    ratio < 2.2 &&
    /\.jpe?g$/i.test(new URL(info.url).pathname) &&
    FREE.test(plain(info.extmetadata?.LicenseShortName?.value))
  );
}

const apiUrl = (params) => {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.search = new URLSearchParams({ action: "query", format: "json", ...params });
  return api;
};
const IMG = { prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "960" };

/** Files directly in a Commons category, then in its first few sub-categories. */
async function categoryFiles(name) {
  const files = [];
  const members = async (title) =>
    Object.values(
      (
        await (
          await get(
            apiUrl({
              generator: "categorymembers",
              gcmtitle: `Category:${title}`,
              gcmtype: "file",
              gcmlimit: "50",
              ...IMG,
            }),
          )
        ).json()
      ).query?.pages ?? {},
    );
  files.push(...(await members(name)));
  const subs =
    (
      await (
        await get(
          apiUrl({
            list: "categorymembers",
            cmtitle: `Category:${name}`,
            cmtype: "subcat",
            cmlimit: "10",
          }),
        )
      ).json()
    ).query?.categorymembers ?? [];
  for (const sub of subs) {
    files.push(...(await members(sub.title.replace("Category:", ""))));
    await pause(500);
  }
  return files;
}

async function find(query, used, city) {
  if (query.startsWith("cat:")) {
    const pages = await categoryFiles(query.slice(4));
    // Biggest first: more likely to be a good photograph than a snapshot.
    pages.sort((a, b) => (b.imageinfo?.[0]?.width ?? 0) - (a.imageinfo?.[0]?.width ?? 0));
    return pages.find((page) => acceptable(page, used));
  }
  // The title or description must share a distinctive word with the query (not just the city).
  const stop = new Set([
    ...city.name.toLowerCase().split(/\W+/),
    "and",
    "the",
    "area",
    "office",
    "international",
    "students",
    "student",
    "services",
    "service",
  ]);
  const words = query
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3 && !stop.has(w));
  const pages = Object.values(
    (
      await (
        await get(
          apiUrl({
            generator: "search",
            gsrnamespace: "6",
            gsrlimit: "30",
            gsrsearch: `${query} filetype:bitmap`,
            ...IMG,
          }),
        )
      ).json()
    ).query?.pages ?? {},
  ).sort((a, b) => a.index - b.index);
  return pages.find((page) => {
    const text =
      `${page.title} ${plain(page.imageinfo?.[0]?.extmetadata?.ImageDescription?.value)}`.toLowerCase();
    return acceptable(page, used) && (!words.length || words.some((w) => text.includes(w)));
  });
}

const credits = existsSync(CREDITS) ? JSON.parse(readFileSync(CREDITS, "utf8")) : {};
const only = process.argv.slice(2);
const used = new Set(Object.values(credits).map((c) => `File:${c.title}`));
for (const city of cities.filter((c) => !only.length || only.includes(c.id))) {
  mkdirSync(at(`public/guides/${city.id}`), { recursive: true });
  for (const slot of await photoSlots(city)) {
    const key = `${city.id}/${slot.key}`;
    if (credits[key]) continue;
    try {
      const pick = await find(slot.query, used, city);
      if (!pick) {
        console.log("none      ", key, "<=", slot.query);
        continue;
      }
      const info = pick.imageinfo[0];
      // Chapter banners run full width, so they are fetched and kept larger than card photos.
      const banner = slot.key.startsWith("banner-");
      // Commons serves thumbnails only at its standard widths (960, 1280, ...), so ask for 1280.
      const big = banner && info.width >= 1280;
      const src = big ? info.thumburl.replace(/\/960px-/, "/1280px-") : info.thumburl;
      const raw = Buffer.from(await (await get(src)).arrayBuffer());
      await sharp(raw)
        .resize(banner ? 1200 : 640, banner ? 520 : 400, { fit: "cover" })
        .webp({ quality: banner ? 60 : 66 })
        .toFile(at(`public/guides/${key}.webp`).pathname);
      used.add(pick.title);
      credits[key] = {
        title: pick.title.replace(/^File:/, ""),
        author: plain(info.extmetadata?.Artist?.value) || "Unknown",
        licence: plain(info.extmetadata.LicenseShortName.value),
        source: info.descriptionurl,
      };
      console.log("photo     ", key, credits[key].licence, "|", credits[key].title);
    } catch (error) {
      console.log("failed    ", key, error.message);
    }
    writeFileSync(CREDITS, `${JSON.stringify(credits, null, 2)}\n`);
    await pause(1200);
  }
}
