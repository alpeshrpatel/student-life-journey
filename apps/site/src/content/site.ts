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
      "Every country and city on the map, with the numbers that matter from the World Bank and UNESCO and a link to the official source for each.",
  },
  eyebrow: "Destinations",
  title: "Where are you headed?",
  lead: "Click a continent to zoom in, point at a city to see it, then open a country: real numbers, official links, universities and a photo of the place.",
  legend: "Show",
  hint: "Click a continent to zoom in, then point at a city.",
  hintTouch: "Tap a continent to zoom in, then pick a country.",
  back: "Whole world",
  world: "Whole world",
  guide: "Read the guide",
  noGuide: "Open the country page",
  planHere: "Plan a move here",
  cities: (count: number) => (count === 1 ? "1 city" : `${count} cities`),
  countries: (count: number) => (count === 1 ? "1 country" : `${count} countries`),
  guides: (count: number) =>
    count === 0 ? "guides coming soon" : count === 1 ? "1 city guide" : `${count} city guides`,
  openGuide: "Open the city guide",
  openCity: (country: string) => `See it on the ${country} page`,
  mapLabel: "World map with a pin on every city listed below, and a few popular routes",
  plan: "Start my plan — free",
  planLead: "Your city isn't here? The app works for any city you type in.",
  tally: { countries: "Countries", cities: "Cities", universities: "Universities linked" },
  open: (name: string) => `Open ${name}`,
  photo: "Photo",
} as const;

/** One page per country: /destinations/<country>. */
export const countryPage = {
  meta: (name: string) => ({
    title: `${name} for students and newcomers — Student Life Journey`,
    description: `${name}: population, prices, international students and more from the World Bank and UNESCO, plus the government's own pages for visas and study, and universities by city.`,
  }),
  back: "All destinations",
  capital: (name: string) => `Capital: ${name}`,
  quest: {
    people: "People",
    bornAbroad: "Born abroad",
    prices: "Everyday prices",
    students: "International students",
    pricesUnit: "US = 100",
    studentsUnit: "studying here",
  },
  numbers: {
    title: "The numbers",
    lead: "Fetched from the organisations that publish them, not typed in by us. Each tile says which year it describes and links to its source. A tile is missing when the publisher has no number for this country.",
    fetched: (when: string) => `Fetched ${when}`,
    people: { label: "People", note: (year: number) => `living here in ${year}` },
    bornAbroad: {
      label: "Born abroad",
      note: (year: number) => `of residents were born in another country (${year})`,
    },
    prices: {
      label: "Everyday prices",
      cheaper: (pct: number) => `${pct}% cheaper than the US for household spending`,
      dearer: (pct: number) => `${pct}% more than the US for household spending`,
      same: "About the same as the US for household spending",
      how: "Worked out from two World Bank series: the PPP rate for household spending divided by the market exchange rate. A country-wide average, so big-city rent is higher.",
    },
    unemployment: {
      label: "Unemployment",
      note: (year: number) => `of the workforce, ${year}`,
      youth: (pct: string) => `Ages 15 to 24: ${pct}`,
    },
    income: {
      label: "Income per person",
      note: (year: number) => `a year in US dollars at local prices (PPP), ${year}`,
    },
    students: {
      label: "International students",
      note: (year: number) => `studying here in ${year}`,
      share: (pct: string) => `${pct} of all students here`,
    },
    india: {
      label: "Students from India",
      note: (year: number) => `studying here in ${year}`,
    },
    currency: { label: "Money", note: (code: string) => `Currency code ${code}` },
  },
  official: {
    title: "Straight from the source",
    lead: "These pages belong to the government. We link to them and give no visa or legal advice. Rules change, so read the official page before you apply for anything.",
    slots: {
      gov: "Government",
      visa: "Visas and immigration",
      study: "Study here",
      stats: "National statistics",
    },
    opened: (when: string) => `Opened ${when}`,
    blocked:
      "Our check could not open this page: the site refuses automated visits or did not answer. Open it to see it for yourself.",
  },
  cities: {
    title: (name: string) => `Cities in ${name}`,
    lead: "Universities and the city's own website, each with its own link.",
    site: "City website",
    unis: "Universities",
    guide: "Read the city guide",
    plan: (name: string) => `Plan a move to ${name}`,
    guideTag: "City guide",
  },
  nearby: { title: (continent: string) => `More in ${continent}` },
  plan: (name: string) => `Plan a move to ${name}`,
  planLead: (name: string) => `Moving to ${name}? Landed turns it into a plan you can follow.`,
  sourcesTitle: "Where the numbers come from",
  sources: {
    worldBank: "World Bank Open Data (CC BY 4.0)",
    unesco: "UNESCO Institute for Statistics",
    iso: "ISO 4217 currency codes",
  },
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
    lead: "Next in line, one for each country people move to most. Each already has its universities and official pages.",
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
    railLabel: "Chapters of this guide",
    /** The same chapters, in the same order, on every city guide. */
    chapters: [
      { id: "decide", label: "Is it for you?" },
      { id: "meet", label: "The city" },
      { id: "money", label: "Money" },
      { id: "hoods", label: "Neighbourhoods" },
      { id: "transit", label: "Getting around" },
      { id: "careers", label: "Campus and careers" },
      { id: "rules", label: "Rules" },
      { id: "food", label: "Food" },
      { id: "people", label: "People" },
      { id: "news", label: "News" },
      { id: "safety", label: "Safety and paperwork" },
      { id: "first-week", label: "First week" },
    ],
    titles: {
      decide: (name: string) => `Is ${name} for you?`,
      meet: (name: string) => `Meet ${name}`,
      money: "What it costs",
      hoods: "Where to live",
      transit: "Getting around",
      careers: "Campuses and careers",
      rules: "Rules newcomers trip over",
      food: "Food and a taste of home",
      people: "Find your people",
      news: "News and local channels",
      safety: "Safety, health and paperwork",
      firstWeek: "Your first week",
    },
    leads: {
      decide: "The honest version: who thrives here, and what catches people out.",
      meet: "The basics, and what the weather really does all year.",
      money: "Official numbers with their source and date.",
      careers: "Your international office first, then who hires here and where to look.",
      rules:
        "Local laws and habits that surprise people from abroad. Each links to the office that sets it.",
      news: "Where locals get their news, and the official city accounts worth following.",
      safety: "Save these before you need them.",
      firstWeek: "Five things to do in your first seven days.",
    },
    quest: {
      rent: "1-bed rent",
      perMonth: "/mo",
      perWeek: "/wk",
      people: "people",
      summerHigh: "summer high",
      wage: "min. wage",
      perHour: "/h",
      sources: "Sources in the Money chapter",
    },
    fitGood: "Great fit if",
    fitThink: "Think twice if",
    facts: "Quick facts",
    climate: {
      title: "The year in temperatures",
      caption: (station: string, unit: string, source: string) =>
        `Average daily high and low by month, ${unit}, ${source} at ${station}.`,
      high: "High",
      low: "Low",
      snow: (amount: string | null) =>
        amount ? `${amount} of snow a year` : "No snow to speak of",
      rain: (amount: string) => `${amount} of rain and melted snow a year`,
      pack: "What to pack",
    },
    rentTitle: "Monthly rent",
    rentRows: { studio: "Studio", oneBed: "1 bed", twoBed: "2 bed" },
    wage: "Minimum wage",
    since: (date: string) => `since ${date}`,
    afford: "Work out what you can afford",
    affordBody:
      "Landed's plan checks a rent against your budget and shows what is left for the month.",
    industries: "Big industries",
    employers: "Big employers",
    boards: "Where to look for jobs",
    workRules: "Working as an international student",
    rulesNational: (country: string) => `Rules everywhere in ${country}`,
    yelp: "Search Yelp by cuisine",
    homeTaste: "A taste of home: grocery searches",
    cuisines: [
      "Indian",
      "Chinese",
      "Korean",
      "Mexican",
      "Middle Eastern",
      "Vietnamese",
      "Vegetarian",
      "Halal",
    ],
    groceries: [
      "Indian grocery",
      "Asian supermarket",
      "Latin grocery",
      "Middle Eastern grocery",
      "African grocery",
      "Halal butcher",
    ],
    yelpNote: "These open Yelp's own search for this city. Reviews and opening hours live there.",
    outlets: "Local news",
    channels: "Official accounts",
    emergency: (number: string) => `Emergency: call ${number}`,
    cityHelp: "City help lines and alerts",
    firstWeekCta: (name: string) => `Start my plan for ${name}`,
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
    national: (country: string) => `For arrivals in ${country}`,
    local: "In this city",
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
