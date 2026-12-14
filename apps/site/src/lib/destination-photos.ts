/**
 * Where a destination's photo is and who to credit for it (CLAUDE.md, Images: every card shows a
 * real photo with its credit). A city that has a guide uses its guide cover; every other city and
 * every country has a photo in public/destinations, fetched by scripts/fetch-destination-photos.mjs.
 */
import coverCredits from "../content/photo-credits.json";
import destinationCredits from "../content/destination-photo-credits.json";

export interface Credit {
  title: string;
  author: string;
  licence: string;
  source: string;
}

export interface Photo {
  src: string;
  /** Missing only while a photo is being fetched; test/destinations.test.mjs fails the build then. */
  credit: Credit | undefined;
}

export function countryPhoto(id: string): Photo {
  return {
    src: `/destinations/countries/${id}.webp`,
    credit: (destinationCredits as Record<string, Credit>)[`countries/${id}`],
  };
}

export function cityPhoto(id: string, guide?: string): Photo {
  if (guide) {
    return {
      src: `/cities/${guide}.webp`,
      credit: (coverCredits as Record<string, Credit>)[guide],
    };
  }
  return {
    src: `/destinations/cities/${id}.webp`,
    credit: (destinationCredits as Record<string, Credit>)[`cities/${id}`],
  };
}

/** "Photo: Alan Stark, CC BY-SA 2.0" — the credit as short text. */
export const creditText = (credit: Credit | undefined, label = "Photo"): string =>
  credit ? `${label}: ${credit.author}, ${credit.licence}` : "";
