/**
 * The Resources page: every site, in one file. To add a site, add a line to `sites`.
 * Links are plain `https` addresses. We do not own, rate or vouch for these sites yet.
 */
export type ResourceGroupId =
  | "renting"
  | "walkthroughs"
  | "maps"
  | "things-to-do"
  | "communities"
  | "flights"
  | "getting-around"
  | "money"
  | "furnishing"
  | "jobs";

export interface ResourceSite {
  name: string;
  url: string;
  group: ResourceGroupId;
  /** One short sentence about what the site is good for. */
  about: string;
}

export const resources = {
  meta: {
    title: "Resources for students moving abroad — Student Life Journey",
    description:
      "The sites other students use to find a home, check it out, meet people and book flights, in one place.",
  },
  title: "Resources",
  lead: "The sites other students use, in one place. Find a home, check it out, meet people, book the flight.",
  jumpLabel: "Jump to a group",
  opensInNewTab: ", opens in a new tab",
  count: { one: "site", other: "sites" },
  ratingsSoon: {
    title: "Ratings and comments are coming",
    body: "Soon you will be able to rate each site and read what other students say about it.",
  },
  disclaimer:
    "These sites belong to other companies. We are not affiliated with them and do not get paid for the links.",
  groups: [
    { id: "renting", title: "Renting", blurb: "Listings, sublets and roommates." },
    {
      id: "walkthroughs",
      title: "Walkthroughs and safety",
      blurb: "See a place before you pay, and spot scams.",
    },
    {
      id: "maps",
      title: "Maps and neighbourhoods",
      blurb: "Distance, walkability and how safe an area feels.",
    },
    { id: "things-to-do", title: "Things to do", blurb: "Food, events, trails and hidden gems." },
    {
      id: "communities",
      title: "Groups and communities",
      blurb: "Facebook, WhatsApp and other places to meet people.",
    },
    { id: "flights", title: "Flights", blurb: "Compare fares and book your trip." },
    { id: "getting-around", title: "Getting around", blurb: "Transit, rides and routes." },
    {
      id: "money",
      title: "Money and phone",
      blurb: "Send money home, budget and get a phone plan.",
    },
    { id: "furnishing", title: "Furnishing", blurb: "Furniture and basics, new or second-hand." },
    { id: "jobs", title: "Jobs", blurb: "Campus and part-time work." },
  ],
} as const;

export const sites: readonly ResourceSite[] = [
  {
    name: "Apartments.com",
    url: "https://www.apartments.com",
    group: "renting",
    about: "Large rental listings with photos and floor plans.",
  },
  {
    name: "Zillow",
    url: "https://www.zillow.com/rentals/",
    group: "renting",
    about: "Rentals and price history across the US.",
  },
  {
    name: "Zumper",
    url: "https://www.zumper.com",
    group: "renting",
    about: "Filter by budget, pets and move-in date.",
  },
  {
    name: "Trulia",
    url: "https://www.trulia.com/for_rent/",
    group: "renting",
    about: "Rentals with neighbourhood insights.",
  },
  {
    name: "HotPads",
    url: "https://hotpads.com",
    group: "renting",
    about: "Map-first search for rentals.",
  },
  {
    name: "Rent.com",
    url: "https://www.rent.com",
    group: "renting",
    about: "Apartments, houses and rooms to rent.",
  },
  {
    name: "PadMapper",
    url: "https://www.padmapper.com",
    group: "renting",
    about: "Every listing on one map.",
  },
  {
    name: "Roomster",
    url: "https://roomster.com",
    group: "renting",
    about: "Find rooms and roommates.",
  },
  {
    name: "Craigslist Housing",
    url: "https://www.craigslist.org",
    group: "renting",
    about: "Sublets and rooms. Be careful about scams.",
  },
  {
    name: "Student.com",
    url: "https://www.student.com",
    group: "renting",
    about: "Student housing near universities, worldwide.",
  },
  {
    name: "Matterport",
    url: "https://matterport.com/discover",
    group: "walkthroughs",
    about: "Browse 3D walkthroughs of real places.",
  },
  {
    name: "Google Street View",
    url: "https://www.google.com/streetview/",
    group: "walkthroughs",
    about: "Look at the street and building from your sofa.",
  },
  {
    name: "HUD tenant rights",
    url: "https://www.hud.gov/topics/rental_assistance/tenantrights",
    group: "walkthroughs",
    about: "Your rights as a tenant, from the US government.",
  },
  {
    name: "FTC rental scams",
    url: "https://consumer.ftc.gov/articles/rental-listing-scams",
    group: "walkthroughs",
    about: "How to spot a rental listing scam.",
  },
  {
    name: "Google Maps",
    url: "https://www.google.com/maps",
    group: "maps",
    about: "Directions, commute times and nearby places.",
  },
  {
    name: "Apple Maps",
    url: "https://maps.apple.com",
    group: "maps",
    about: "Directions and transit on iPhone.",
  },
  {
    name: "Walk Score",
    url: "https://www.walkscore.com",
    group: "maps",
    about: "How walkable and transit-friendly an address is.",
  },
  {
    name: "Niche",
    url: "https://www.niche.com/places-to-live/",
    group: "maps",
    about: "Neighbourhood grades from residents.",
  },
  {
    name: "AreaVibes",
    url: "https://www.areavibes.com",
    group: "maps",
    about: "Livability, cost and amenities by area.",
  },
  {
    name: "CrimeMapping",
    url: "https://www.crimemapping.com",
    group: "maps",
    about: "Recent reported incidents on a map.",
  },
  {
    name: "Yelp",
    url: "https://www.yelp.com",
    group: "things-to-do",
    about: "Reviews for food, services and shops.",
  },
  {
    name: "Eventbrite",
    url: "https://www.eventbrite.com",
    group: "things-to-do",
    about: "Events and meetups near you.",
  },
  {
    name: "Meetup",
    url: "https://www.meetup.com",
    group: "things-to-do",
    about: "Join local interest groups.",
  },
  {
    name: "Tripadvisor",
    url: "https://www.tripadvisor.com",
    group: "things-to-do",
    about: "Attractions and things to do.",
  },
  {
    name: "AllTrails",
    url: "https://www.alltrails.com",
    group: "things-to-do",
    about: "Hiking and running trails.",
  },
  {
    name: "Atlas Obscura",
    url: "https://www.atlasobscura.com",
    group: "things-to-do",
    about: "Unusual places to visit.",
  },
  {
    name: "Facebook Groups",
    url: "https://www.facebook.com/groups/",
    group: "communities",
    about: "City, university and nationality groups.",
  },
  {
    name: "WhatsApp Communities",
    url: "https://www.whatsapp.com/communities",
    group: "communities",
    about: "Group chats for your campus and city.",
  },
  {
    name: "Reddit",
    url: "https://www.reddit.com",
    group: "communities",
    about: "City and university subreddits.",
  },
  {
    name: "Discord",
    url: "https://discord.com",
    group: "communities",
    about: "Student servers and interest groups.",
  },
  {
    name: "Telegram",
    url: "https://telegram.org",
    group: "communities",
    about: "Community channels and group chats.",
  },
  {
    name: "Nextdoor",
    url: "https://nextdoor.com",
    group: "communities",
    about: "Hyper-local neighbourhood posts.",
  },
  {
    name: "Google Flights",
    url: "https://www.google.com/travel/flights",
    group: "flights",
    about: "Fast fare search with price tracking.",
  },
  {
    name: "Skyscanner",
    url: "https://www.skyscanner.com",
    group: "flights",
    about: "Compare many airlines and flexible dates.",
  },
  {
    name: "Kayak",
    url: "https://www.kayak.com/flights",
    group: "flights",
    about: "Compare fares and hotels.",
  },
  {
    name: "Momondo",
    url: "https://www.momondo.com",
    group: "flights",
    about: "Find cheap flights across sites.",
  },
  {
    name: "Expedia",
    url: "https://www.expedia.com/Flights",
    group: "flights",
    about: "Flights and bundles.",
  },
  {
    name: "Transit",
    url: "https://transitapp.com",
    group: "getting-around",
    about: "Live bus and train times.",
  },
  {
    name: "Citymapper",
    url: "https://citymapper.com",
    group: "getting-around",
    about: "Multi-mode routes in major cities.",
  },
  { name: "Uber", url: "https://www.uber.com", group: "getting-around", about: "Rides on demand." },
  { name: "Lyft", url: "https://www.lyft.com", group: "getting-around", about: "Rides on demand." },
  {
    name: "Rome2rio",
    url: "https://www.rome2rio.com",
    group: "getting-around",
    about: "Plan long trips by train, bus or flight.",
  },
  {
    name: "Wise",
    url: "https://wise.com",
    group: "money",
    about: "Low-fee international money transfers.",
  },
  {
    name: "Remitly",
    url: "https://www.remitly.com",
    group: "money",
    about: "Send money to family abroad.",
  },
  {
    name: "NerdWallet",
    url: "https://www.nerdwallet.com",
    group: "money",
    about: "Guides to banking and credit.",
  },
  {
    name: "Mint Mobile",
    url: "https://www.mintmobile.com",
    group: "money",
    about: "Prepaid phone plans.",
  },
  {
    name: "IKEA",
    url: "https://www.ikea.com",
    group: "furnishing",
    about: "Affordable furniture and home basics.",
  },
  {
    name: "Facebook Marketplace",
    url: "https://www.facebook.com/marketplace/",
    group: "furnishing",
    about: "Second-hand furniture near you.",
  },
  {
    name: "OfferUp",
    url: "https://offerup.com",
    group: "furnishing",
    about: "Local second-hand deals.",
  },
  {
    name: "Amazon",
    url: "https://www.amazon.com",
    group: "furnishing",
    about: "Bedding, kitchen and basics, delivered.",
  },
  {
    name: "Target",
    url: "https://www.target.com",
    group: "furnishing",
    about: "Dorm and apartment essentials.",
  },
  {
    name: "Handshake",
    url: "https://joinhandshake.com",
    group: "jobs",
    about: "Campus jobs and internships.",
  },
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com",
    group: "jobs",
    about: "Jobs and professional networking.",
  },
  {
    name: "Indeed",
    url: "https://www.indeed.com",
    group: "jobs",
    about: "Search part-time and full-time jobs.",
  },
  {
    name: "Glassdoor",
    url: "https://www.glassdoor.com",
    group: "jobs",
    about: "Company reviews and salaries.",
  },
];
