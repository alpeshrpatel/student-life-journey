import type { City } from "../cities.js";
import type { BannerChapter, CityGuide } from "./types.js";

/** Chapters that open with a full-width photo, in page order. */
export const bannerChapters: readonly BannerChapter[] = [
  "decide",
  "meet",
  "money",
  "careers",
  "rules",
  "news",
  "safety",
];

/** Lower-case, dash-separated key for a card's name, used in image file names. */
export const slug = (name: string): string =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export interface PhotoSlot {
  key: string;
  query: string;
}

/**
 * Every card that shows a photo in a guide, and the Wikimedia Commons query that finds it. Used by
 * `scripts/fetch-guide-photos.mjs`, the page and the tests, so a new card cannot ship without one.
 * A card's own `photoQuery` wins; the default is its name and the city.
 */
export async function photoSlots(city: City): Promise<PhotoSlot[]> {
  const mod = (await import(`./${city.id}.ts`)) as Record<string, CityGuide>;
  const guide = Object.values(mod)[0]!;
  const out: PhotoSlot[] = [];
  for (const m of guide.transit.modes)
    out.push({ key: `transit-${slug(m.name)}`, query: m.photoQuery ?? `${m.name} ${city.name}` });
  for (const f of guide.food.areas)
    out.push({ key: `food-${slug(f.name)}`, query: f.photoQuery ?? `${f.name} ${city.name}` });
  for (const o of guide.community.offices)
    out.push({ key: `office-${slug(o.label)}`, query: o.photoQuery ?? o.label.split(":")[0]! });
  for (const h of guide.hoods)
    out.push({ key: `hood-${slug(h.name)}`, query: h.photoQuery ?? `${h.name} ${city.name}` });
  for (const chapter of bannerChapters)
    out.push({ key: `banner-${chapter}`, query: guide.profile.banners[chapter] });
  return out;
}
