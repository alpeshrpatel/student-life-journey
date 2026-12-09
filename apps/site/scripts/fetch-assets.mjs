/**
 * One-off asset fetch, run by hand: `node scripts/fetch-assets.mjs [icons|photos] [ids]`.
 * The results are committed, so the site never loads anything from another host.
 *
 * Icons: each site's own touch icon or favicon, asked for once (founder decision, S-R2-064).
 * A site that refuses automated requests keeps a lettermark; do not work around a refusal.
 * Photos: Wikimedia Commons only, under CC0, public domain, CC BY or CC BY-SA, with credits.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { cities } from "../src/content/cities.ts";
import { logoSlug, sites } from "../src/content/resources.ts";
import { home } from "../src/content/site.ts";

const AGENT = "slj-asset-fetch/1.0";
const at = (path) => new URL(`../${path}`, import.meta.url);
const get = async (url) => {
  const res = await fetch(url, {
    headers: { "user-agent": AGENT },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res;
};

async function iconCandidates(site) {
  const found = [];
  try {
    const res = await get(site.url);
    const html = await res.text();
    for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
      const rel = /rel=["']?([^"'>]+)/i.exec(tag)?.[1]?.toLowerCase() ?? "";
      const href = /href=["']([^"']+)["']/i.exec(tag)?.[1];
      if (!href || !rel.includes("icon") || rel.includes("mask")) continue;
      const size = Number(/sizes=["']?(\d+)/i.exec(tag)?.[1] ?? (rel.includes("apple") ? 180 : 16));
      found.push({ url: new URL(href.replaceAll("&amp;", "&"), res.url).href, size });
    }
  } catch (error) {
    // A refusal of the page is a refusal of the site: stop here.
    if (/^(401|403|429)$/.test(error.message)) return [];
  }
  const origin = new URL(site.url).origin;
  found.sort((a, b) => b.size - a.size);
  return [...found.map((f) => f.url), `${origin}/apple-touch-icon.png`, `${origin}/favicon.ico`];
}

/** The largest PNG inside an .ico file, or the input unchanged. */
function unwrapIco(buffer) {
  if (buffer.length < 6 || buffer.readUInt32LE(0) !== 0x00010000) return buffer;
  let best = null;
  for (let i = 0; i < buffer.readUInt16LE(4); i++) {
    const entry = 6 + i * 16;
    const data = buffer
      .subarray(buffer.readUInt32LE(entry + 12))
      .subarray(0, buffer.readUInt32LE(entry + 8));
    if (data.readUInt32BE(0) === 0x89504e47 && (!best || data.length > best.length)) best = data;
  }
  return best ?? buffer;
}

async function icon(site) {
  // Reddit communities share Reddit's mark; drawing them as lettermarks keeps them apart.
  if (site.name.startsWith("r/")) return null;
  for (const url of await iconCandidates(site)) {
    try {
      const raw = unwrapIco(Buffer.from(await (await get(url)).arrayBuffer()));
      const meta = await sharp(raw).metadata();
      if ((meta.width ?? 0) < 32) continue;
      const out = await sharp(raw, { density: 192 })
        .resize(64, 64, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 80 })
        .toBuffer();
      writeFileSync(at(`public/logos/${logoSlug(site.name)}.webp`), out);
      return { name: site.name, file: `${logoSlug(site.name)}.webp`, source: url };
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

async function icons() {
  const rows = [];
  const queue = [...sites];
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      for (let site; (site = queue.shift());) {
        const row = await icon(site);
        console.log(row ? "icon      " : "lettermark", site.name);
        if (row) rows.push(row);
      }
    }),
  );
  rows.sort((a, b) => a.name.localeCompare(b.name));
  const today = new Date().toISOString().slice(0, 10);
  // Keep the Simple Icons table that scripts/brand-icons.mjs writes.
  const kept = existsSync(at("public/logos/LICENSES.md"))
    ? readFileSync(at("public/logos/LICENSES.md"), "utf8").split("## From Simple Icons")[1]
    : undefined;
  writeFileSync(
    at("public/logos/LICENSES.md"),
    `# Site icons\n\nEach icon is the trademark of its owner and is shown only to identify the link beside it.\nWe are not affiliated with these companies. See ADR-0032 for the rules and removal requests.\n\n| File | Site | Fetched from | Licence or terms | Date | Removal requests |\n|---|---|---|---|---|---|\n${rows.map((r) => `| ${r.file} | ${r.name} | ${r.source} | Owner's trademark; no licence granted | ${today} | The site owner (see ADR-0032) |`).join("\n")}\n` +
      (kept ? `\n## From Simple Icons${kept}` : ""),
  );
  console.log(`${rows.length} of ${sites.length} icons`);
}

const FREE = /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i;
const plain = (value) =>
  (value ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Destinations on Home's move-plan card that have no city guide get a cover too.
const covers = home.pass.routes
  .map((route) => route.to)
  .filter((to) => !cities.some((city) => city.id === to.photo))
  .map((to) => ({ id: to.photo, name: to.city, photoQuery: to.photoQuery }));

/** Fetches every cover, or only the ids listed (`photos london,sydney`); keeps the other credits. */
async function photos(only) {
  const file = at("src/content/photo-credits.json");
  const credits = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  for (const city of [...cities, ...covers]) {
    if (only && !only.includes(city.id)) continue;
    const api = new URL("https://commons.wikimedia.org/w/api.php");
    api.search = new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrnamespace: "6",
      gsrlimit: "25",
      gsrsearch: `${city.photoQuery} filetype:bitmap`,
      prop: "imageinfo",
      iiprop: "url|size|extmetadata",
      iiurlwidth: "1280",
    });
    const pages = Object.values((await (await get(api)).json()).query?.pages ?? {}).sort(
      (a, b) => a.index - b.index,
    );
    const pick = pages.find((page) => {
      const info = page.imageinfo[0];
      const ratio = info.width / info.height;
      return (
        !/\(bw\)|september|night/i.test(page.title) &&
        info.width >= 1600 &&
        ratio > 1.3 &&
        ratio < 2.1 &&
        /\.jpe?g$/i.test(new URL(info.url).pathname) &&
        FREE.test(plain(info.extmetadata.LicenseShortName?.value))
      );
    });
    if (!pick) {
      console.log("no photo  ", city.name);
      continue;
    }
    const info = pick.imageinfo[0];
    const raw = Buffer.from(await (await get(info.thumburl)).arrayBuffer());
    await sharp(raw)
      .resize(960, 640, { fit: "cover" })
      .webp({ quality: 68 })
      .toFile(at(`public/cities/${city.id}.webp`).pathname);
    credits[city.id] = {
      title: pick.title.replace(/^File:/, ""),
      author: plain(info.extmetadata.Artist?.value) || "Unknown",
      licence: plain(info.extmetadata.LicenseShortName.value),
      source: info.descriptionurl,
    };
    console.log("photo     ", city.name, credits[city.id].licence, pick.title);
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  writeFileSync(file, `${JSON.stringify(credits, null, 2)}\n`);
}

const what = process.argv[2];
if (!what || what === "photos") await photos(process.argv[3]?.split(","));
if (!what || what === "icons") await icons();
