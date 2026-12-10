/**
 * One typed data file per city (`guides/<city id>.ts`) feeds the interactive city guide. To add a
 * city: add it to `cities.ts`, copy a guide file, fill it in, register it in `guides/index.ts`.
 *
 * Rules for content (docs/plan/site/CITY_GUIDES.md):
 * - Every `url` is a public page we opened or found through the publisher's own search listing.
 *   Never invent a link, and never add a WhatsApp or Telegram invite we cannot check: leave the
 *   "submit a group" slot instead.
 * - `checked` is the day the links and facts were last looked at (ISO date). Re-check, then bump it.
 * - No prices or rents unless a source and its date go beside the number.
 * This file imports nothing so Node tests can load the data files directly.
 */
export interface GuideLink {
  label: string;
  url: string;
  note?: string;
  /** Wikimedia Commons search for this card's photo (campus photos for offices). */
  photoQuery?: string;
}

export interface LineGroup {
  name: string;
  color?: string;
}

export interface TransitMode {
  name: string;
  kind: "Metro" | "Light rail" | "Commuter rail" | "Bus" | "Streetcar" | "Ferry";
  blurb: string;
  lines?: readonly LineGroup[];
  url: string;
  photoQuery?: string;
}

export interface TransitPass {
  name: string;
  who: string;
  blurb: string;
  url: string;
}

export type Budget = "cheap" | "mid" | "special";

export interface FoodArea {
  name: string;
  budget: Budget;
  blurb: string;
  photoQuery?: string;
}

export interface Michelin {
  /** Official Michelin Guide page for the city, or the country hub when the city has no selection. */
  url: string;
  starredUrl?: string;
  bibUrl?: string;
  covered: boolean;
  note: string;
}

export type HoodTag = "cheap" | "walkable" | "quiet" | "lively";

export interface Hood {
  name: string;
  campuses: string;
  tags: readonly HoodTag[];
  blurb: string;
  getting: string;
  photoQuery?: string;
}

/** A fact with the public page it comes from. */
export interface Sourced {
  url: string;
  /** Who published it, shown beside the number, e.g. "HUD FY2027 Fair Market Rents". */
  source: string;
}

export interface Rule {
  title: string;
  body: string;
  url: string;
}

export interface Outlet {
  label: string;
  kind: "Newspaper" | "Public radio" | "TV news" | "Local news site";
  url: string;
}

export interface Channel {
  /** Who runs the account, e.g. "City of Boston". */
  owner: string;
  platform: "Instagram" | "YouTube" | "Facebook" | "X" | "TikTok";
  url: string;
}

/** Countries with guides; `countries.ts` holds what is the same in every city of one country. */
export type CountryId = "us" | "ca" | "uk" | "au";

/** The decision layer of a guide: numbers, fit, rules, news. Every number carries its source. */
export interface CityProfile {
  /** One line under the city name on the cover. */
  tagline: string;
  /** Two or three short badges on the cover, e.g. "Best for: finance, media". */
  badges: readonly string[];
  /** Latest census count. `area` names it when it is not the city itself, e.g. "Greater Sydney". */
  population: { value: number; area?: string } & Sourced;
  /**
   * The national rent survey in local currency (US: HUD Fair Market Rents). `area` names the survey
   * area; `perWeek` is for countries that quote rent weekly. `studio` is left out where the survey
   * has no studio figure.
   */
  rent: {
    area: string;
    year: string;
    studio?: number;
    oneBed: number;
    twoBed: number;
    perWeek?: boolean;
  } & Sourced;
  /**
   * 1991-2020 monthly normals from the national weather service, January first. Units follow the
   * country (`countries.ts`): °F and inches in the US, °C, cm of snow and mm of rain elsewhere.
   * `rain` is all precipitation; `snow` is left out where the service does not publish it.
   */
  climate: {
    station: string;
    highs: readonly number[];
    lows: readonly number[];
    snow?: number;
    rain: number;
  } & Sourced;
  /** Sales tax, HST, VAT or GST, in percent. */
  salesTax: { rate: number } & Sourced;
  incomeTax: { summary: string } & Sourced;
  /** Hourly adult minimum, in local currency. */
  minWage: { amount: number; since: string } & Sourced;
  fit: { good: readonly string[]; think: readonly string[] };
  /** Time zone, airports, districts and the like: label and value. */
  facts: readonly { label: string; value: string }[];
  careers: {
    industries: readonly string[];
    employers: readonly GuideLink[];
    boards: readonly GuideLink[];
  };
  rules: readonly Rule[];
  news: readonly Outlet[];
  channels: readonly Channel[];
  /** 311, emergency alerts and other safety pages. */
  safety: readonly GuideLink[];
  firstWeek: readonly string[];
  /** Commons searches for the chapter banner photos. */
  banners: Readonly<Record<BannerChapter, string>>;
}

/** Chapters that open with a full-width photo; `bannerChapters` in photo-slots.ts lists them. */
export type BannerChapter = "decide" | "meet" | "money" | "careers" | "rules" | "news" | "safety";

export interface CityGuide {
  id: string;
  country: CountryId;
  /** ISO date (YYYY-MM-DD) the links and facts below were last checked. */
  checked: string;
  intro: string;
  transit: {
    modes: readonly TransitMode[];
    passes: readonly TransitPass[];
    apps: readonly GuideLink[];
  };
  /** `michelin` is left out where the Michelin Guide has no selection in the country. */
  food: { areas: readonly FoodArea[]; michelin?: Michelin };
  community: {
    offices: readonly GuideLink[];
    meetupUrl: string;
  };
  hoods: readonly Hood[];
  essentials: readonly GuideLink[];
  profile: CityProfile;
}
