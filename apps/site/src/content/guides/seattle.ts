import type { CityGuide } from "./types.js";

export const seattle: CityGuide = {
  id: "seattle",
  country: "us",
  checked: "2026-12-09",
  intro:
    "Hills, water and rain. Link light rail runs north to the University of Washington, and an ORCA card works on nearly everything.",
  transit: {
    modes: [
      {
        name: "Link light rail",
        photoQuery: "Sound Transit Link train",
        kind: "Light rail",
        blurb:
          "The 1 Line runs from Lynnwood through downtown and the University of Washington to the airport; the 2 Line serves the Eastside.",
        lines: [{ name: "1 Line" }, { name: "2 Line" }],
        url: "https://www.soundtransit.org",
      },
      {
        name: "King County Metro buses",
        photoQuery: "King County Metro bus",
        kind: "Bus",
        blurb: "The bus network that reaches almost everywhere else.",
        url: "https://kingcounty.gov/en/dept/metro",
      },
      {
        name: "Sounder and ferries",
        photoQuery: "Washington State Ferries",
        kind: "Commuter rail",
        blurb: "Commuter trains south to Tacoma and north to Everett; ferries cross Puget Sound.",
        url: "https://www.soundtransit.org",
      },
    ],
    passes: [
      {
        name: "ORCA card",
        who: "Everyone",
        blurb: "One card for Link, Metro, Sounder, ferries and more.",
        url: "https://www.myorca.com",
      },
      {
        name: "UW U-PASS",
        who: "University of Washington students",
        blurb: "UW explains how its student transit pass works.",
        url: "https://transportation.uw.edu/u-pass",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "University District: the Ave",
        photoQuery: "University Way the Ave",
        budget: "cheap",
        blurb: "Student-priced noodles, teriyaki and bubble tea around UW.",
      },
      {
        name: "Chinatown-International District",
        photoQuery: "Hing Hay Park International District",
        budget: "cheap",
        blurb: "Pho, dim sum and bakeries on the light rail.",
      },
      {
        name: "Capitol Hill and Fremont",
        photoQuery: "Capitol Hill Pike Pine",
        budget: "mid",
        blurb: "Cafes and neighbourhood restaurants with plenty of vegetarian options.",
      },
      {
        name: "Ballard and Pike Place",
        photoQuery: "Pike Place Market",
        budget: "special",
        blurb: "Seafood and market-led dining for a treat.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/selection/united-states/restaurants",
      covered: false,
      note: "Seattle has no Michelin Guide restaurant selection at last check. This is the guide's US hub, where a selection would appear.",
    },
  },
  community: {
    offices: [
      {
        label: "University of Washington: International Student Services",
        url: "https://iss.washington.edu",
        photoQuery: "Drumheller Fountain University of Washington",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--wa--Seattle&source=GROUPS",
  },
  hoods: [
    {
      name: "University District",
      photoQuery: "Suzzallo Library University of Washington",
      campuses: "University of Washington",
      tags: ["cheap", "walkable"],
      blurb:
        "The student neighbourhood, with the Ave on your doorstep and light rail at the campus edge.",
      getting: "1 Line to U District or Husky Stadium.",
    },
    {
      name: "Capitol Hill",
      photoQuery: "Cal Anderson Park",
      campuses: "Seattle University, commute to UW",
      tags: ["lively", "walkable"],
      blurb: "Nightlife, cafes and tall apartment buildings, one rail ride to UW.",
      getting: "1 Line to Capitol Hill.",
    },
    {
      name: "Fremont and Ballard",
      photoQuery: "Fremont Troll",
      campuses: "Commute to UW",
      tags: ["lively", "quiet"],
      blurb: "Small-town feel inside the city, linked by buses.",
      getting: "King County Metro buses.",
    },
    {
      name: "Bellevue",
      photoQuery: "Bellevue skyline",
      campuses: "Commute to tech campuses",
      tags: ["quiet"],
      blurb: "Across the lake, with new apartments and the 2 Line.",
      getting: "2 Line and buses.",
    },
  ],
  essentials: [
    { label: "Washington DOL (ID and licence)", url: "https://dol.wa.gov" },
    { label: "City of Seattle", url: "https://www.seattle.gov" },
  ],
  profile: {
    tagline: "Cloud computing meets cloudy skies: a tech hub between mountains and water.",
    badges: [
      "Best for: cloud, software, aerospace",
      "Weather: mild and rainy",
      "No state income tax",
    ],
    population: {
      value: 737015,
      source: "US Census 2020",
      url: "https://www.census.gov/quickfacts/fact/table/seattlecitywashington/POP010220",
    },
    rent: {
      area: "ZIP 98105, University District (near UW)",
      year: "FY2027",
      studio: 2300,
      oneBed: 2390,
      twoBed: 2800,
      source: "HUD FY2027 Fair Market Rents (Small Area)",
      url: "https://www.huduser.gov/datasets/fmr/fmr2027/summary?reporttype=hmfa&year=2027&hmfa=METRO42660MM7600",
    },
    climate: {
      station: "Seattle-Tacoma Airport",
      highs: [48, 50, 54, 59, 66, 71, 77, 78, 72, 60, 52, 47],
      lows: [38, 38, 40, 43, 49, 53, 57, 57, 54, 47, 41, 37],
      snow: 6.3,
      rain: 39.3,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 10.55,
      source: "Washington Department of Revenue",
      url: "https://dor.wa.gov/sites/default/files/2026-08/Q426_LSU-flyer-by-county.pdf",
    },
    incomeTax: {
      summary: "No state income tax on wages",
      source: "Washington Department of Revenue",
      url: "https://dor.wa.gov/taxes-rates",
    },
    minWage: {
      amount: 21.3,
      since: "2026-01-01",
      source: "City of Seattle",
      url: "https://www.seattle.gov/laborstandards/ordinances/minimum-wage",
    },
    fit: {
      good: [
        "You want to work in cloud, software, games or aerospace",
        "You like mild weather: rarely very hot or very cold",
        "You love hiking, mountains and water",
        "You want to keep more pay: no state income tax",
      ],
      think: [
        "Winters are grey and dark early, with lots of drizzle",
        "Rent is high near downtown and the university",
        "Sales tax is among the highest in the US",
        "Big tech hiring rises and falls",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Pacific Time (PT)",
      },
      {
        label: "Airport",
        value: "Seattle-Tacoma (SEA), on Link light rail",
      },
      {
        label: "Next door",
        value: "Bellevue, Redmond and Kirkland across Lake Washington",
      },
      {
        label: "Nickname",
        value: "The Emerald City",
      },
    ],
    careers: {
      industries: [
        "Cloud and software",
        "Online retail",
        "Aerospace",
        "Coffee and retail",
        "Health research",
      ],
      employers: [
        {
          label: "Amazon",
          url: "https://www.amazon.jobs",
        },
        {
          label: "Microsoft",
          url: "https://careers.microsoft.com",
        },
        {
          label: "Boeing",
          url: "https://www.boeing.com/careers",
        },
        {
          label: "Starbucks",
          url: "https://www.starbucks.com/careers/",
        },
        {
          label: "Costco",
          url: "https://www.costco.com/jobs.html",
        },
      ],
      boards: [
        {
          label: "WorkSourceWA (State of Washington)",
          url: "https://www.worksourcewa.com",
        },
        {
          label: "City of Seattle jobs",
          url: "https://www.governmentjobs.com/careers/seattle",
        },
      ],
    },
    rules: [
      {
        title: "Strong renter rules",
        body: "Seattle requires notice before a rent increase and limits move-in costs. The city's renting guide explains your rights.",
        url: "https://www.seattle.gov/rentinginseattle",
      },
      {
        title: "Cannabis is legal at 21, with limits",
        body: "Adults 21 and over may buy it from licensed shops, but not use it in public. It is still illegal under federal law.",
        url: "https://lcb.wa.gov",
      },
      {
        title: "Food waste is not trash",
        body: "Seattle bans food and compostables from the garbage: they go in the compost cart, recycling in the blue cart.",
        url: "https://www.seattle.gov/utilities",
      },
    ],
    news: [
      {
        label: "The Seattle Times",
        kind: "Newspaper",
        url: "https://www.seattletimes.com",
      },
      {
        label: "KUOW",
        kind: "Public radio",
        url: "https://www.kuow.org",
      },
      {
        label: "KING 5",
        kind: "TV news",
        url: "https://www.king5.com",
      },
    ],
    channels: [
      {
        owner: "City of Seattle",
        platform: "Instagram",
        url: "https://www.instagram.com/CityOfSeattleGov/",
      },
      {
        owner: "City of Seattle",
        platform: "Facebook",
        url: "https://www.facebook.com/cityofseattlegov/",
      },
      {
        owner: "City of Seattle",
        platform: "X",
        url: "https://twitter.com/CityOfSeattle",
      },
      {
        owner: "Sound Transit",
        platform: "Instagram",
        url: "https://instagram.com/soundtransit",
      },
      {
        owner: "Sound Transit",
        platform: "YouTube",
        url: "https://www.youtube.com/user/SoundTransit",
      },
    ],
    safety: [
      {
        label: "City of Seattle Customer Service Bureau",
        url: "https://www.seattle.gov/customer-service-bureau",
        note: "Non-emergency city help and complaints.",
      },
      {
        label: "AlertSeattle",
        url: "https://alert.seattle.gov",
        note: "Free official alerts about storms, smoke and emergencies.",
      },
    ],
    firstWeek: [
      "Get an ORCA card for buses, light rail and ferries",
      "Sign up for AlertSeattle",
      "Buy a good rain jacket (locals skip umbrellas)",
      "Take the ferry to Bainbridge Island on a clear day",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Space Needle Seattle",
      meet: "Pike Place Market Public Market Center sign",
      money: "Amazon Spheres Seattle",
      careers: "Seattle South Lake Union",
      rules: "Capitol Hill Seattle houses",
      news: "Seattle Central Library",
      safety: "Mount Rainier from Kerry Park",
    },
  },
};
