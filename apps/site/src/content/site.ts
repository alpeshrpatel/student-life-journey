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
  /** The wordmark over the headline; the hero ends on it with the button (the "lockup"). */
  wordmark: "Landed",
  /** The headline, a word at a time: the hero animation stamps one word a beat. */
  title: ["Pack", "light.", "Land", "ready."],
  lead: "Pick where you're going and get an ordered list of what to do first, what a place really costs and the sites people there use.",
  primary: "Start your move",
  secondary: "Explore destinations",
  note: "Free · no sign-up · no ads",
  photos: "Photos",
  /**
   * The move-plan section under the hero: the flight card on the dotted world map. Made-up
   * examples, labelled as such; a route every five seconds. Destination photos are covers in
   * public/cities (fetch-assets.mjs photos), credited under the card.
   */
  plan: {
    eyebrow: "Moving cities or countries?",
    title: ["Your whole move,", "in", "one plan."],
    lead: "Tell us where you're going and when. You get the days to go, what a month there really costs and the tasks in the order to do them.",
    action: "Begin your plan",
  },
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
        from: { code: "DEL", country: "India", flag: "in" },
        to: {
          code: "JFK",
          city: "New York",
          country: "United States",
          flag: "us",
          photo: "new-york",
          photoQuery: "Manhattan view from Top of the Rock Empire State Building",
        },
        days: 30,
        budget: "$2,100",
        tasks: "9 of 23",
      },
      {
        from: { code: "YVR", country: "Canada", flag: "ca" },
        to: {
          code: "SYD",
          city: "Sydney",
          country: "Australia",
          flag: "au",
          photo: "sydney",
          photoQuery: "Sydney Opera House Harbour Bridge skyline",
        },
        days: 45,
        budget: "A$2,150",
        tasks: "4 of 24",
      },
      {
        from: { code: "BOM", country: "India", flag: "in" },
        to: {
          code: "LHR",
          city: "London",
          country: "United Kingdom",
          flag: "gb",
          photo: "london",
          photoQuery: "Palace of Westminster Elizabeth Tower Westminster Bridge",
        },
        days: 21,
        budget: "£1,180",
        tasks: "7 of 22",
      },
      {
        from: { code: "SIN", country: "Singapore", flag: "sg" },
        to: {
          code: "BER",
          city: "Berlin",
          country: "Germany",
          flag: "de",
          photo: "berlin",
          photoQuery: "Berlin Spree Museum Island Fernsehturm",
        },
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
    tabsLabel: "Guide sections",
    tabs: [
      { id: "transit", label: "Getting around" },
      { id: "food", label: "Food" },
      { id: "community", label: "Community" },
      { id: "hoods", label: "Neighbourhoods" },
      { id: "essentials", label: "Essentials" },
    ],
    checked: (date: string) => `Checked ${date}`,
    source: "Source",
    filters: {
      food: [
        { id: "all", label: "Everything" },
        { id: "cheap", label: "Student budget" },
        { id: "mid", label: "Mid-range" },
        { id: "special", label: "Special night" },
      ],
      hoods: [
        { id: "all", label: "All areas" },
        { id: "cheap", label: "Cheaper" },
        { id: "walkable", label: "Walkable" },
        { id: "lively", label: "Lively" },
        { id: "quiet", label: "Quiet" },
      ],
    },
    transitIntro: "Systems, passes and apps. Open a card for the lines and the official page.",
    passes: "Passes and fare cards",
    apps: "Apps",
    foodIntro:
      "Food areas sorted by budget. We name areas, not single restaurants, because those change.",
    michelinTitle: "Michelin Guide picks",
    michelinLead:
      "Official Michelin Guide pages. Stars and listings change each year, so we link to the live list.",
    michelinAll: "All starred restaurants",
    michelinBib: "Bib Gourmand: good value",
    michelinCity: "Michelin Guide page",
    communityIntro: "Start with your university, then the open communities.",
    offices: "Your university's international office",
    reddit: "Reddit communities",
    facebook: "Facebook group searches",
    facebookNote:
      "These open Facebook's own group search. We cannot check who runs a group, so we do not list single groups.",
    meetup: "Meetups",
    meetupLink: "Find groups near here on Meetup",
    chat: "WhatsApp and Telegram groups",
    chatBody:
      "We only list invite links we can check, and we have none for this city yet. Know a student or expat group that is open to new people? Send it and we will check it and add it.",
    chatCta: "Group submissions open soon",
    hoodsIntro:
      "Pick a trait to narrow the list. Rents change fast, so ask for current prices before you sign.",
    campuses: "Near",
    getting: "Getting there",
    essentialsIntro:
      "Official pages for the paperwork you will meet in your first weeks. Links only: check each office for what applies to you.",
    national: "For arrivals in the US",
    local: "In this city",
    costs: {
      title: "What it costs",
      body: "Typical rent, utilities and transit for a month, with the date we checked them.",
    },
    updated: "Spot something out of date? Tell us from the app's feedback button.",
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
