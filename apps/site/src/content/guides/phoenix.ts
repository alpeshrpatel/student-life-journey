import type { CityGuide } from "./types.js";

export const phoenix: CityGuide = {
  id: "phoenix",
  country: "us",
  checked: "2026-12-09",
  intro:
    "A spread-out desert metro. Most students live in Tempe or downtown and plan around the light rail and the heat.",
  transit: {
    modes: [
      {
        name: "Valley Metro Rail",
        kind: "Light rail",
        blurb:
          "Light rail links downtown Phoenix, Tempe (including ASU) and Mesa. Tempe also runs a streetcar loop.",
        url: "https://www.valleymetro.org",
      },
      {
        name: "Valley Metro Bus",
        photoQuery: "Valley Metro bus",
        kind: "Bus",
        blurb:
          "Buses cover the wider metro; the grid is big, so check frequency before you sign a lease.",
        url: "https://www.valleymetro.org",
      },
    ],
    passes: [
      {
        name: "Valley Metro fares and passes",
        who: "Everyone",
        blurb: "Valley Metro publishes current fares, passes and discounts.",
        url: "https://www.valleymetro.org",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Mill Avenue, Tempe",
        photoQuery: "Mill Avenue Tempe",
        budget: "mid",
        blurb: "The walkable strip beside ASU: coffee, burritos, late-night bites.",
      },
      {
        name: "Mesa and Chandler",
        photoQuery: "Downtown Mesa Arizona",
        budget: "cheap",
        blurb: "Big strip-mall food scenes with international menus and student prices.",
      },
      {
        name: "Roosevelt Row, downtown Phoenix",
        photoQuery: "Roosevelt Row mural",
        budget: "mid",
        blurb: "Murals, patios and local restaurants near ASU Downtown.",
      },
      {
        name: "Old Town Scottsdale",
        photoQuery: "Old Town Scottsdale",
        budget: "special",
        blurb: "Resort-style dining for a parent visit.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/arizona/phoenix_2875757/restaurants",
      covered: false,
      note: "Arizona has no Michelin Guide restaurant selection of its own at last check. This is the guide's Phoenix page, which shows whatever it lists.",
    },
  },
  community: {
    offices: [
      {
        label: "ASU: International Student and Scholar Center",
        url: "https://issc.asu.edu",
        photoQuery: "Old Main Arizona State University",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--az--Phoenix&source=GROUPS",
  },
  hoods: [
    {
      name: "Tempe",
      photoQuery: "Tempe Town Lake",
      campuses: "Arizona State University",
      tags: ["lively", "walkable"],
      blurb: "The student heart of the metro, with Mill Avenue and the light rail on its doorstep.",
      getting: "Walk, bike or take the rail.",
    },
    {
      name: "Downtown Phoenix",
      photoQuery: "Downtown Phoenix skyline",
      campuses: "ASU Downtown",
      tags: ["lively"],
      blurb: "Dense, with new apartments and the best transit connections.",
      getting: "Light rail runs through the middle.",
    },
    {
      name: "Mesa",
      photoQuery: "Mesa Arizona Temple",
      campuses: "Commute to ASU Tempe",
      tags: ["cheap", "quiet"],
      blurb: "Roomier and cheaper; you will want to be near a rail stop.",
      getting: "Light rail along the main road to Tempe.",
    },
    {
      name: "Chandler",
      photoQuery: "Arizona Avenue Chandler Arizona",
      campuses: "Commute to ASU Polytechnic and Tempe",
      tags: ["quiet"],
      blurb: "Suburban and calm. Plan for a bike or a car.",
      getting: "Buses and driving.",
    },
  ],
  essentials: [
    { label: "Arizona MVD (ID and licence)", url: "https://azmvdnow.gov" },
    { label: "City of Phoenix", url: "https://www.phoenix.gov" },
  ],
  profile: {
    tagline: "Desert sun, a huge public university and fast-growing chip factories.",
    badges: [
      "Best for: semiconductors, health, finance",
      "Summers: extreme heat",
      "Lower rent than the coasts",
    ],
    population: {
      value: 1608139,
      source: "US Census 2020",
      url: "https://www.census.gov/quickfacts/fact/table/phoenixcityarizona/POP010220",
    },
    rent: {
      area: "ZIP 85281, Tempe (near ASU)",
      year: "FY2027",
      studio: 1440,
      oneBed: 1560,
      twoBed: 1810,
      source: "HUD FY2027 Fair Market Rents (Small Area)",
      url: "https://www.huduser.gov/datasets/fmr/fmr2027/summary?reporttype=hmfa&year=2027&hmfa=METRO38060M38060",
    },
    climate: {
      station: "Phoenix Sky Harbor Airport",
      highs: [68, 71, 78, 86, 94, 104, 106, 105, 100, 89, 76, 66],
      lows: [46, 49, 54, 61, 70, 79, 84, 84, 78, 66, 54, 45],
      snow: 0.0,
      rain: 7.2,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 9.1,
      source: "City of Phoenix (2.8% city rate since July 2025) plus state and county",
      url: "https://www.phoenix.gov/finance/plt/taxes/rates",
    },
    incomeTax: {
      summary: "2.5% flat",
      source: "Arizona Department of Revenue",
      url: "https://azdor.gov/individual-income-tax-information",
    },
    minWage: {
      amount: 15.15,
      since: "2026-01-01",
      source: "Industrial Commission of Arizona",
      url: "https://www.azica.gov/labor-department",
    },
    fit: {
      good: [
        "You want lower rent than the coasts",
        "You work in semiconductors, health care, finance or education",
        "You love sunshine and mild winters",
        "You want a big university campus life at ASU",
      ],
      think: [
        "Summer highs pass 100°F for months; heat is a real health risk",
        "You will probably need a car or to live near light rail",
        "The metro is very spread out",
        "Arizona does not change clocks for daylight saving",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Mountain Standard Time all year (no daylight saving)",
      },
      {
        label: "Airport",
        value: "Phoenix Sky Harbor (PHX), linked to Valley Metro Rail",
      },
      {
        label: "Next door",
        value: "Tempe, Mesa, Scottsdale and Chandler",
      },
      {
        label: "Nickname",
        value: "Valley of the Sun",
      },
    ],
    careers: {
      industries: [
        "Semiconductors",
        "Health care",
        "Finance and payments",
        "Aerospace",
        "Education",
      ],
      employers: [
        {
          label: "Banner Health",
          url: "https://www.bannerhealth.com/careers",
        },
        {
          label: "Honeywell Aerospace",
          url: "https://www.honeywell.com/us/en/careers",
        },
        {
          label: "American Express",
          url: "https://www.americanexpress.com/en-us/careers/",
        },
      ],
      boards: [
        {
          label: "ARIZONA@WORK (State of Arizona)",
          url: "https://arizonaatwork.com",
        },
        {
          label: "City of Phoenix jobs",
          url: "https://www.phoenix.gov/administration/departments/hr.html",
        },
      ],
    },
    rules: [
      {
        title: "Your rental must stay cool",
        body: "Phoenix requires air conditioning to cool to 82°F and evaporative coolers to 86°F. Report a landlord who will not fix it.",
        url: "https://azcourts.gov/legalinfohub/Legal-Info-FAQs/Air-Conditioning-A-C-Issues",
      },
      {
        title: "Know your renter rights",
        body: "The city explains Arizona's landlord and tenant law, deposits and repairs, and where to get help.",
        url: "https://www.phoenix.gov/administration/departments/humanservices/programs-services/tenant-landlord-rights.html",
      },
      {
        title: "Cannabis is legal at 21, with limits",
        body: "Adults 21 and over may buy it from licensed shops, but not use it in public. It is still illegal under federal law.",
        url: "https://www.azdhs.gov/licensing/marijuana/index.php",
      },
      {
        title: "Blue barrel recycling",
        body: "Phoenix collects recycling in the blue barrel and trash in the black one.",
        url: "https://www.phoenix.gov/publicworks/garbage",
      },
    ],
    news: [
      {
        label: "The Arizona Republic",
        kind: "Newspaper",
        url: "https://www.azcentral.com",
      },
      {
        label: "KJZZ",
        kind: "Public radio",
        url: "https://kjzz.org",
      },
      {
        label: "12News",
        kind: "TV news",
        url: "https://www.12news.com",
      },
    ],
    channels: [
      {
        owner: "City of Phoenix",
        platform: "Instagram",
        url: "https://www.instagram.com/cityofphoenixaz/",
      },
      {
        owner: "City of Phoenix",
        platform: "Facebook",
        url: "https://www.facebook.com/CityofPhoenixAZ/",
      },
      {
        owner: "City of Phoenix",
        platform: "YouTube",
        url: "https://www.youtube.com/user/cityofphoenixaz",
      },
      {
        owner: "City of Phoenix",
        platform: "X",
        url: "https://twitter.com/cityofphoenixaz",
      },
    ],
    safety: [
      {
        label: "myPHX311",
        url: "https://www.phoenix.gov/myphx311",
        note: "Non-emergency city help.",
      },
      {
        label: "Phoenix heat safety",
        url: "https://www.phoenix.gov/heat",
        note: "Cooling centres, water and heat warnings.",
      },
    ],
    firstWeek: [
      "Load a Valley Metro card or use the app for light rail",
      "Learn where the nearest cooling centre is",
      "Never leave anyone, or a phone, in a parked car",
      "Carry water from May to October",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Camelback Mountain Phoenix",
      meet: "Desert Botanical Garden Phoenix",
      money: "Downtown Phoenix skyline",
      careers: "Arizona State University Tempe campus",
      rules: "Roosevelt Row Phoenix",
      news: "Arizona State Capitol Phoenix",
      safety: "South Mountain Park Phoenix",
    },
  },
};
