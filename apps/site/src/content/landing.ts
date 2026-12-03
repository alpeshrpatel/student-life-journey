/**
 * Every word on the landing page, so a later translation is one file.
 * Each sentence must be true in the shipped app (11_GO_TO_MARKET.md §13). A section for a feature
 * that has not shipped is labelled "Coming soon" and says so in its text.
 */
export const landing = {
  meta: {
    title: "Student Life Journey — Know what to do next",
    description:
      "Tell us where you're going, when you arrive and your budget. We'll show you what matters first.",
  },
  header: {
    name: "Student Life Journey",
    openApp: "Open the app",
    resources: "Resources",
    skip: "Skip to content",
  },
  cta: "Start my plan — free",
  hero: {
    eyebrow: "Moving to a new city?",
    title: "Know what to do next.",
    lead: "Tell us where you're going, when you arrive and your budget. We'll show you what matters first.",
    note: "No ads. Nothing for sale.",
    example: {
      caption: "Example plan, Pune to Phoenix",
      days: 21,
      sentence: "days until you land in Phoenix",
      priority: "Find housing",
      level: "Critical",
    },
  },
  steps: {
    title: "Three answers, then your first step",
    items: [
      {
        title: "Your route",
        body: "Where you are coming from, where you are going and when you arrive.",
      },
      {
        title: "Your money and housing",
        body: "Your monthly budget, and whether you already have a place.",
      },
      { title: "Your first step", body: "A countdown to arrival and what matters first." },
    ],
  },
  /** The Resources teaser: city photos and the marks of sites listed on /resources. */
  explore: {
    title: "Everything else, in one place",
    lead: "Homes, flights, groups, jobs and guides to eight US cities, gathered on one free page. No sign-in.",
    link: "Browse all resources",
    pause: "Pause the moving logos",
    rows: [
      [
        "Zillow",
        "Reddit",
        "Google Maps",
        "Yelp",
        "Facebook Groups",
        "WhatsApp Communities",
        "Kayak",
        "Handshake",
        "Wise",
        "Transit",
        "Meetup",
        "Tripadvisor",
      ],
      [
        "YMGrad",
        "Yocket",
        "Zumper",
        "Trulia",
        "Google Flights",
        "Uber",
        "Lyft",
        "Indeed",
        "Glassdoor",
        "IKEA",
        "Target",
        "Eventbrite",
        "AllTrails",
        "Discord",
      ],
    ],
  },
  comingSoon: "Coming soon",
  /** Describes the Plan screen (R1). */
  journey: {
    title: "Before you leave, arrival day, first week",
    lead: "A short, ordered list for before arrival, your first 24 hours and your first week.",
    soonLead:
      "We're building this: a short, ordered list for before arrival, your first 24 hours and your first week.",
    phases: [
      {
        title: "Before you leave",
        items: ["Sort out housing", "Plan your transport", "Set up your phone and money"],
      },
      { title: "First 24 hours", items: ["Get into your home", "Get connected", "Eat and rest"] },
      {
        title: "First week",
        items: ["Cover home basics and food", "Learn your routes", "Finish setting up money"],
      },
    ],
  },
  /** Describes the Housing screen (R1). */
  realCost: {
    title: "See the real cost",
    body: "Monthly cost and move-in cash for any listing, checked against your budget.",
    soonBody:
      "We're building this: monthly cost and move-in cash for any listing, checked against your budget.",
    link: "Check a listing",
    rows: [
      { label: "Rent", amount: 780 },
      { label: "Utilities", amount: 85 },
      { label: "Transit", amount: 64 },
    ],
    totalLabel: "A month",
    total: 929,
    caption: "An example with made-up numbers. Your own numbers stay private.",
  },
  boundaries: {
    title: "What this is not",
    lists: [
      { title: "We don't do", body: "Listings, bookings, visas, courses." },
      { title: "We never", body: "Invent prices or places, show ads, sell your data." },
    ],
  },
  start: { title: "Start before you pack" },
  footer: {
    disclaimer: "Not affiliated with any university, landlord or government.",
    privacy: "Privacy",
    terms: "Terms",
  },
  notFound: { title: "We can't find that page.", home: "Go to the home page" },
} as const;

/**
 * What the app can do today. Set one to `true` when its screen ships: the "Coming soon" label goes,
 * the wording changes to the present tense and any link into the screen appears.
 */
export const features = {
  plan: false,
  housing: false,
};

export const sections = {
  openingAnimation: true,
  /** Privacy and Terms pages do not exist yet (S-R1-082): no empty links. */
  legalLinks: false,
};
