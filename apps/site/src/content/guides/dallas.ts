import type { CityGuide } from "./types.js";

export const dallas: CityGuide = {
  id: "dallas",
  country: "us",
  checked: "2026-12-09",
  intro:
    "A sprawling metro built around cars. Rail helps in the middle, so check how you will get to campus and the grocery store before choosing where to live.",
  transit: {
    modes: [
      {
        name: "DART Rail",
        photoQuery: "DART light rail train",
        kind: "Light rail",
        blurb:
          "Colour-named lines link downtown Dallas, Deep Ellum, Plano, Richardson and the airport.",
        lines: [
          { name: "Red", color: "#c8102e" },
          { name: "Blue", color: "#0072ce" },
          { name: "Green", color: "#00843d" },
          { name: "Orange", color: "#ff6900" },
        ],
        url: "https://www.dart.org",
      },
      {
        name: "DART buses and streetcar",
        photoQuery: "Dallas Streetcar Union Station",
        kind: "Bus",
        blurb:
          "Buses reach neighbourhoods off the rail; a short streetcar runs through downtown and Oak Cliff.",
        url: "https://www.dart.org",
      },
      {
        name: "Trinity Railway Express",
        photoQuery: "Trinity Railway Express train",
        kind: "Commuter rail",
        blurb: "Train between Dallas and Fort Worth.",
        url: "https://www.dart.org",
      },
    ],
    passes: [
      {
        name: "GoPass app",
        who: "Everyone",
        blurb: "Buy and show DART tickets from your phone. See DART's site for fares and passes.",
        url: "https://www.dart.org",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Richardson and Plano",
        photoQuery: "Downtown Plano Texas",
        budget: "cheap",
        blurb: "Huge Indian, Korean and Chinese food scenes in the north, near UT Dallas.",
      },
      {
        name: "Deep Ellum",
        photoQuery: "Deep Ellum mural",
        budget: "mid",
        blurb: "Live music, tacos and late-night bites, on the rail.",
      },
      {
        name: "Bishop Arts, Oak Cliff",
        photoQuery: "Bishop Arts District",
        budget: "mid",
        blurb: "A walkable district of small restaurants and cafes.",
      },
      {
        name: "Uptown and Highland Park",
        photoQuery: "Highland Park Village",
        budget: "special",
        blurb: "Polished dining for special nights.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/texas/dallas_2954570/restaurants",
      bibUrl: "https://guide.michelin.com/us/en/texas/dallas_2954570/restaurants/bib-gourmand",
      starredUrl: "https://guide.michelin.com/us/en/texas/restaurants/1-star-michelin",
      covered: true,
      note: "Texas has its own Michelin Guide selection. The starred link covers the whole state.",
    },
  },
  community: {
    offices: [
      {
        label: "UT Dallas: International Student Services",
        url: "https://isso.utdallas.edu",
        photoQuery: "University of Texas at Dallas",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--tx--Dallas&source=GROUPS",
  },
  hoods: [
    {
      name: "Richardson",
      photoQuery: "University of Texas at Dallas",
      campuses: "UT Dallas",
      tags: ["cheap", "quiet"],
      blurb: "Student apartments and big grocery stores around the campus.",
      getting: "Red and Orange Lines, buses and bikes.",
    },
    {
      name: "Plano",
      photoQuery: "Plano Texas Legacy",
      campuses: "Commute to UT Dallas",
      tags: ["quiet"],
      blurb: "Suburban and well served by supermarkets; plan for a car.",
      getting: "Red and Orange Lines; buses.",
    },
    {
      name: "University Park",
      photoQuery: "Dallas Hall Southern Methodist University",
      campuses: "SMU",
      tags: ["quiet", "walkable"],
      blurb: "A leafy neighbourhood around campus with a pricey rent.",
      getting: "Walk, bike or the Red and Blue Lines nearby.",
    },
    {
      name: "Uptown and Deep Ellum",
      photoQuery: "Klyde Warren Park Dallas",
      campuses: "Commute downtown",
      tags: ["lively", "walkable"],
      blurb: "The most walkable parts of the city, with rail close.",
      getting: "Green, Blue and Red Lines.",
    },
  ],
  essentials: [
    { label: "Texas DPS (ID and licence)", url: "https://www.dps.texas.gov" },
    { label: "City of Dallas", url: "https://dallascityhall.com" },
  ],
  profile: {
    tagline: "A fast-growing Texas metro with big companies, big spaces and no state income tax.",
    badges: ["Best for: business, tech, telecom", "Summers: very hot", "No state income tax"],
    population: {
      value: 1304379,
      source: "US Census 2020",
      url: "https://www.census.gov/quickfacts/fact/table/dallascitytexas/POP010220",
    },
    rent: {
      area: "ZIP 75080, Richardson (near UT Dallas)",
      year: "FY2027",
      studio: 1720,
      oneBed: 1770,
      twoBed: 2080,
      source: "HUD FY2027 Fair Market Rents (Small Area)",
      url: "https://www.huduser.gov/datasets/fmr/fmr2027/summary?reporttype=hmfa&year=2027&hmfa=METRO19100M19100",
    },
    climate: {
      station: "Dallas-Fort Worth Airport",
      highs: [56, 61, 69, 76, 84, 92, 96, 96, 89, 78, 67, 58],
      lows: [36, 40, 48, 55, 64, 72, 76, 76, 68, 57, 46, 38],
      snow: 1.6,
      rain: 37.0,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 8.25,
      source: "Texas Comptroller",
      url: "https://comptroller.texas.gov/taxes/sales/",
    },
    incomeTax: {
      summary: "No state income tax",
      source: "Texas Comptroller",
      url: "https://comptroller.texas.gov/taxes/",
    },
    minWage: {
      amount: 7.25,
      since: "2009-07-24",
      source: "Texas Workforce Commission (federal minimum)",
      url: "https://www.twc.texas.gov/programs/texas-minimum-wage-law",
    },
    fit: {
      good: [
        "You want a growing job market with lower rent than the coasts",
        "You work in business, finance, telecom, tech or aviation",
        "You want to keep more pay: no state income tax",
        "You like warm winters",
      ],
      think: [
        "Summers regularly pass 100°F",
        "You will probably need a car",
        "Recreational cannabis is illegal in Texas",
        "Campuses and offices are spread across the suburbs",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Central Time (CT)",
      },
      {
        label: "Airports",
        value: "DFW International and Dallas Love Field (DAL)",
      },
      {
        label: "Next door",
        value: "Fort Worth, Plano, Richardson, Irving and Arlington",
      },
      {
        label: "Nickname",
        value: "Big D",
      },
    ],
    careers: {
      industries: [
        "Finance and banking",
        "Telecom",
        "Semiconductors",
        "Airlines and logistics",
        "Health care",
      ],
      employers: [
        {
          label: "Texas Instruments",
          url: "https://www.ti.com/careers",
        },
        {
          label: "AT&T",
          url: "https://www.att.jobs",
        },
        {
          label: "Toyota North America",
          url: "https://www.toyota.com/careers/",
        },
        {
          label: "Goldman Sachs Dallas",
          url: "https://www.goldmansachs.com/careers/",
        },
      ],
      boards: [
        {
          label: "WorkInTexas (State of Texas)",
          url: "https://www.workintexas.com",
        },
      ],
    },
    rules: [
      {
        title: "Know your renter rights",
        body: "The Texas Attorney General explains leases, deposits, repairs and what a landlord may not do.",
        url: "https://www.texasattorneygeneral.gov/consumer-protection/home-real-estate-and-travel/renters-rights",
      },
      {
        title: "Cannabis is illegal here",
        body: "Recreational cannabis is illegal in Texas. Only a narrow medical programme exists, and possession can mean arrest.",
        url: "https://www.dps.texas.gov/section/compassionate-use-program",
      },
      {
        title: "Recycling rules",
        body: "Dallas lists what goes in the blue recycling cart, and what must stay out.",
        url: "https://dallascityhall.com/departments/sanitation/Pages/recycling.aspx",
      },
    ],
    news: [
      {
        label: "The Dallas Morning News",
        kind: "Newspaper",
        url: "https://www.dallasnews.com",
      },
      {
        label: "KERA News",
        kind: "Public radio",
        url: "https://www.keranews.org",
      },
      {
        label: "WFAA",
        kind: "TV news",
        url: "https://www.wfaa.com",
      },
    ],
    channels: [
      {
        owner: "Dallas Emergency Management",
        platform: "Facebook",
        url: "https://www.facebook.com/DallasEMCR/",
      },
      {
        owner: "Dallas Emergency Management",
        platform: "X",
        url: "https://x.com/DallasEMCR",
      },
      {
        owner: "DART",
        platform: "Instagram",
        url: "https://instagram.com/dartdaily/",
      },
      {
        owner: "DART",
        platform: "Facebook",
        url: "https://www.facebook.com/DARTDallas/",
      },
      {
        owner: "DART",
        platform: "X",
        url: "https://twitter.com/dartmedia",
      },
    ],
    safety: [
      {
        label: "Dallas 311",
        url: "https://dallascityhall.com/services/311/Pages/about-us.aspx",
        note: "Non-emergency city help, also through the Dallas 311 app.",
      },
      {
        label: "Dallas Office of Emergency Management",
        url: "https://dallascityhall.com/departments/officeemergencymanagement/Pages/default.aspx",
        note: "Storm, tornado and heat preparedness.",
      },
    ],
    firstWeek: [
      "Download the GoPass app for DART trains and buses",
      "Learn where to shelter during a tornado warning",
      "Plan for a car, or live on a DART rail line",
      "Keep water with you in summer",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Dallas Arts District Meyerson Symphony Center",
      meet: "Klyde Warren Park Dallas",
      money: "Dallas skyline Margaret Hunt Hill Bridge",
      careers: "Legacy West Plano",
      rules: "Swiss Avenue Historic District Dallas",
      news: "Dallas City Hall",
      safety: "Dallas Arboretum",
    },
  },
};
