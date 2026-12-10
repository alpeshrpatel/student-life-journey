import type { TaskCategory } from "@slj/domain";
import credits from "./photo-credits.json";

/**
 * Credited Wikimedia Commons photos copied from the site's guides by
 * `apps/site/scripts/copy-app-photos.mjs` (CLAUDE.md "Images"). Each id has a 320 and a 640 px
 * webp in `public/photos`. They stay `alt=""` and always show their credit.
 */
export type PhotoId = keyof typeof credits;

export interface PhotoCredit {
  title: string;
  author: string;
  licence: string;
  source: string;
}

export const PHOTO_CREDITS: Readonly<Record<PhotoId, PhotoCredit>> = credits;

export function photoSrc(id: PhotoId, width: 320 | 640): string {
  return `/photos/${id}-${String(width)}.webp`;
}

/** The photo that stands for each task category on task rows and filter chips. */
export const CATEGORY_PHOTO: Readonly<Record<TaskCategory, PhotoId>> = {
  TRAVEL: "travel",
  HOUSING: "housing",
  CONNECTIVITY: "connectivity",
  FOOD: "food",
  TRANSPORT: "transport",
  MONEY: "money",
  SAFETY: "safety",
  HEALTH: "health",
  DAILY_LIVING: "daily",
};

/** "Author · CC BY-SA 4.0", the short credit shown beside a photo. Author text is HTML-free. */
export function shortCredit(id: PhotoId): string {
  const credit = PHOTO_CREDITS[id];
  return `${credit.author} · ${credit.licence}`;
}
