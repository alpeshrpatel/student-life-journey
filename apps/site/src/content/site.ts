/**
 * Words for the site's frame and its new pages: the navigation, Home, Destinations, City guides and
 * Pricing. The How it works page keeps its words in `landing.ts`. Every sentence must be true in the
 * shipped app (11_GO_TO_MARKET.md §3 and §13); see docs/plan/site/WEBSITE_PLAN.md.
 */

/** The site navigation, in order. `My plan` is the app button, kept apart from these links. */
export const nav = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/destinations", label: "Destinations" },
  { href: "/city-guides", label: "City guides" },
  { href: "/resources", label: "Resources" },
  { href: "/pricing", label: "Pricing" },
] as const;

export const site = {
  name: "Student Life Journey",
  myPlan: "My plan",
  menu: "Menu",
  navLabel: "Site",
  footer: {
    resources: "All sites and links",
  },
} as const;

export const home = {
  meta: {
    title: "Student Life Journey — Your whole move, in one place",
    description:
      "Moving to a new city or country? Pick where you're going, get an ordered plan for the move and find the sites people there use. Free, no sign-in.",
  },
  eyebrow: "Moving cities or countries?",
  title: ["Your whole move,", "in", "one plan."],
  lead: "Pick where you're going and get an ordered list of what to do first, what a place really costs and the sites people there use.",
  primary: "Begin your plan",
  secondary: "Explore destinations",
  note: "Free · no sign-up · no ads",
  /** The move-plan card. Made-up examples, labelled as such; they shuffle every five seconds. */
  pass: {
    label: "Move plan",
    example: "Example",
    pause: "Pause",
    play: "Play",
    stats: { days: "Days to go", budget: "A month", tasks: "Tasks done" },
    checklist: [
      "Find a place to live",
      "Plan your trip from the airport",
      "Set up your phone and money",
    ],
    routes: [
      {
        from: { code: "BOM", country: "India", flag: "in" },
        to: { code: "PHX", country: "United States", flag: "us" },
        days: 21,
        budget: "$929",
        tasks: "7 of 22",
      },
      {
        from: { code: "YVR", country: "Canada", flag: "ca" },
        to: { code: "SYD", country: "Australia", flag: "au" },
        days: 45,
        budget: "A$2,150",
        tasks: "4 of 24",
      },
      {
        from: { code: "DEL", country: "India", flag: "in" },
        to: { code: "LHR", country: "United Kingdom", flag: "gb" },
        days: 30,
        budget: "£1,180",
        tasks: "9 of 23",
      },
      {
        from: { code: "SIN", country: "Singapore", flag: "sg" },
        to: { code: "BER", country: "Germany", flag: "de" },
        days: 60,
        budget: "€1,050",
        tasks: "2 of 21",
      },
    ],
  },
  popular: {
    title: "Popular destinations · tap one to start",
    cities: (names: readonly string[]) =>
      names.length > 2 ? `${names.slice(0, 2).join(", ")} and more` : names.join(" and "),
  },
  features: {
    title: "What you can do here",
    lead: "Some of it works today. The rest is on the way, and says so.",
    live: "Ready",
    soon: "Coming soon",
  },
  where: {
    title: "Where are you headed?",
    lead: "Start from a continent, then a country, then a city.",
    link: "Open the map",
  },
  how: {
    title: "Three answers, then your first step",
    link: "See how it works",
  },
} as const;

export const destinationsPage = {
  meta: {
    title: "Destinations — Student Life Journey",
    description:
      "A map of the places people move to, by continent, country and city, with a guide for each city that has one.",
  },
  eyebrow: "Destinations",
  title: "Where are you headed?",
  lead: "Pick a continent to zoom in, then find your country and city.",
  legend: "Show",
  world: "Whole world",
  guide: "Read the guide",
  noGuide: "Guide coming soon",
  planHere: "Plan a move here",
  cities: (count: number) => (count === 1 ? "1 city" : `${count} cities`),
  mapLabel: "World map with a pin on every city listed below",
  plan: "Start my plan — free",
  planLead: "Your city isn't here? The app works for any city you type in.",
} as const;

export const guidesPage = {
  meta: {
    title: "City guides — Student Life Journey",
    description:
      "Guides to the cities students move to: universities, transit and where to find people, with every useful link on one page.",
  },
  eyebrow: "City guides",
  title: "Know the city before you land.",
  lead: "One page per city: who studies there, how people get around and where to find your people.",
  read: "Read the guide",
  more: {
    title: "More cities on the way",
    lead: "These are on the map without a guide yet.",
    link: "See every destination",
  },
  resources: "Open every link for",
  guide: {
    back: "All city guides",
    glance: "At a glance",
    universities: "Universities",
    transit: "Getting around",
    transitBody: (name: string) => `${name} runs the buses and trains.`,
    people: "Find your people",
    peopleBody: "Long-standing city and campus communities on Reddit:",
    soon: "Coming soon",
    sections: [
      {
        id: "neighbourhoods",
        title: "Neighbourhoods",
        body: "Where students live, and what each area is like for getting to campus.",
      },
      {
        id: "costs",
        title: "What it costs",
        body: "Typical rent, utilities and transit for a month, with the date we checked them.",
      },
      {
        id: "first-week",
        title: "Your first week here",
        body: "SIM, bank, transit card and groceries, in the order that works in this city.",
      },
    ],
    plan: "Plan my move here",
    movingTo: (name: string) => `Moving to ${name}?`,
    photo: "Photo",
  },
} as const;

export const pricing = {
  meta: {
    title: "Pricing — Student Life Journey",
    description: "Student Life Journey is free while we build it. No card and no sign-in.",
  },
  eyebrow: "Pricing",
  title: "Free while we build it.",
  lead: "Everything that works today is free. No card, no sign-in, no ads.",
  plan: {
    name: "Free",
    price: "$0",
    period: "for everything that's ready",
    cta: "Open my plan",
    includes: "What you get",
  },
  faq: {
    title: "Questions",
    items: [
      {
        q: "Why is it free?",
        a: "We are still building the app, and we want people moving now to use it and tell us what's missing.",
      },
      {
        q: "Do I need an account?",
        a: "No. You get a plan the moment you open the app.",
      },
      {
        q: "Will it always be free?",
        a: "We will say so on this page before anything changes.",
      },
      {
        q: "Do you sell my data or show ads?",
        a: "No. We don't show ads and we don't sell your data.",
      },
    ],
  },
} as const;
