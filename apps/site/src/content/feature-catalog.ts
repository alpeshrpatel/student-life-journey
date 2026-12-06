/**
 * Every feature the site shows on Home and Pricing, in one list. docs/plan/site/FEATURES.md holds
 * one section per entry (same `id`), where each feature is worked out before it is built.
 *
 * `status` must match the shipped app: `live` features link to where they work, `soon` ones are
 * labelled "Coming soon" and link nowhere (11_GO_TO_MARKET.md §13). The housing and plan entries
 * must agree with the `features` flags in landing.ts (test/site.test.mjs checks). This file imports
 * nothing, so the Node tests can load it as it is.
 */

export type FeatureStatus = "live" | "soon";

export interface Feature {
  id: string;
  title: string;
  body: string;
  status: FeatureStatus;
  /** A page on this site (`/…`) or a screen in the app (`app:/…`). Only for `live` features. */
  href?: `/${string}` | `app:/${string}`;
  /** Inline SVG path data on a 24 × 24 grid, drawn with a 2 px stroke. */
  icon: string;
  /** A real screen of the feature, in public/features (screenshots of the app or of this site). */
  image?: { src: `/features/${string}.webp`; width: number; height: number; alt: string };
}

const ICONS = {
  globe:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  book: "M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2.5ZM4 19.5A2 2 0 0 0 6 22h14M9 7h7",
  checklist: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  house: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6",
  pin: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  link: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
  route:
    "M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M9 16h6a3 3 0 0 0 0-6h-1",
  chat: "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12Z",
  file: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8M8 17h5",
} as const;

export const catalog: readonly Feature[] = [
  {
    id: "destinations",
    title: "Destinations map",
    body: "Zoom from a continent to a country to a city, and open its guide.",
    status: "live",
    href: "/destinations",
    icon: ICONS.globe,
    image: {
      src: "/features/destinations.webp",
      width: 800,
      height: 495,
      alt: "The Destinations map zoomed to North America, with a pin and name for each city",
    },
  },
  {
    id: "city-guides",
    title: "City guides",
    body: "Universities, transit and communities for eight US cities.",
    status: "live",
    href: "/city-guides",
    icon: ICONS.book,
    image: {
      src: "/features/city-guides.webp",
      width: 800,
      height: 431,
      alt: "City guide cards with photos of Phoenix, New York, Boston, the Bay Area and four more cities",
    },
  },
  {
    id: "countdown-tasks",
    title: "Countdown and next steps",
    body: "Days until you land, and the tasks that matter first.",
    status: "live",
    href: "app:/signin",
    icon: ICONS.checklist,
    image: {
      src: "/features/countdown.webp",
      width: 800,
      height: 694,
      alt: "The app's home screen: 12 days until you land in Phoenix, a housing warning and the next step",
    },
  },
  {
    id: "housing-cost",
    title: "Housing cost check",
    body: "Monthly cost and move-in cash for a place, checked against your budget.",
    status: "live",
    href: "app:/housing",
    icon: ICONS.house,
    image: {
      src: "/features/housing.webp",
      width: 560,
      height: 700,
      alt: "A housing result: tight on budget, with rent, utilities, internet and transport adding up to a monthly total",
    },
  },
  {
    id: "resources",
    title: "Every useful site",
    body: "Homes, flights, groups and jobs, gathered on one free page.",
    status: "live",
    href: "/resources",
    icon: ICONS.link,
    image: {
      src: "/features/resources.webp",
      width: 800,
      height: 450,
      alt: "The Resources page: everything for your move in one place, with a Phoenix city card",
    },
  },
  {
    id: "plan-phases",
    title: "Before you leave to first week",
    body: "An ordered list for before you fly, your first 24 hours and your first week.",
    status: "soon",
    icon: ICONS.route,
  },
  {
    id: "places",
    title: "Places near your new home",
    body: "Groceries, clinics, banks and transit around the address you move to.",
    status: "soon",
    icon: ICONS.pin,
  },
  {
    id: "documents",
    title: "Documents and first 90 days",
    body: "What to keep with you, and what to finish by day 30, 60 and 90.",
    status: "soon",
    icon: ICONS.file,
  },
  {
    id: "ask",
    title: "Ask about your move",
    body: "Questions answered from your own plan, in plain words.",
    status: "soon",
    icon: ICONS.chat,
  },
];
