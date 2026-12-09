/**
 * Copies credited guide photos into the app (apps/web) for task, visa, documents and rule cards,
 * run by hand: `node scripts/copy-app-photos.mjs`. Reuses photos this repo already fetched from
 * Wikimedia Commons (CLAUDE.md "Images"), so their licence and credit are already checked.
 * Writes apps/web/public/photos/<id>-{320,640}.webp and apps/web/src/content/photo-credits.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const at = (path) => new URL(`../${path}`, import.meta.url);
const credits = JSON.parse(readFileSync(at("src/content/guides/photo-credits.json"), "utf8"));

/** App photo id → guide photo it comes from. */
const PICKS = {
  travel: "phoenix/banner-money",
  housing: "boston/banner-rules",
  homes: "bay-area/banner-rules",
  connectivity: "seattle/banner-news",
  food: "seattle/banner-meet",
  transport: "boston/transit-the-t-mbta-subway",
  money: "boston/banner-money",
  safety: "new-york/banner-safety",
  health: "boston/banner-safety",
  daily: "boston/banner-meet",
  documents: "boston/banner-news",
  rules: "phoenix/banner-news",
  study: "phoenix/banner-careers",
  work: "new-york/banner-careers",
  family: "dallas/banner-meet",
  visit: "bay-area/banner-meet",
};

const out = new URL("../../web/public/photos/", import.meta.url);
mkdirSync(out, { recursive: true });
const written = {};
for (const [id, key] of Object.entries(PICKS)) {
  const credit = credits[key];
  if (credit === undefined) throw new Error(`no credit for ${key}`);
  const source = at(`public/guides/${key}.webp`);
  for (const width of [320, 640]) {
    await sharp(readFileSync(source))
      .resize({ width, height: Math.round(width * 0.5), fit: "cover" })
      .webp({ quality: 72 })
      .toFile(new URL(`${id}-${String(width)}.webp`, out).pathname);
  }
  written[id] = credit;
}
writeFileSync(
  new URL("../../web/src/content/photo-credits.json", import.meta.url),
  `${JSON.stringify(written, null, 2)}\n`,
);
console.log(`copied ${String(Object.keys(written).length)} photos`);
