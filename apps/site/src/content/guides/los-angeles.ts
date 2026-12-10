import type { CityGuide } from "./types.js";

export const losAngeles: CityGuide = {
  id: "los-angeles",
  country: "us",
  checked: "2026-12-09",
  intro:
    "A very big city. A rail line helps, but most students pick a neighbourhood near campus and take buses or bikes for the rest.",
  transit: {
    modes: [
      {
        name: "Metro Rail",
        photoQuery: "Los Angeles Metro Rail train",
        kind: "Metro",
        blurb:
          "Six lettered lines (A, B, C, D, E, K) link downtown, Hollywood, Santa Monica, Pasadena, Long Beach and more. The D Line reaches Koreatown and Wilshire.",
        lines: [
          { name: "A" },
          { name: "B" },
          { name: "C" },
          { name: "D" },
          { name: "E" },
          { name: "K" },
        ],
        url: "https://www.metro.net",
      },
      {
        name: "Metro and LADOT buses",
        photoQuery: "Los Angeles Metro bus",
        kind: "Bus",
        blurb: "Buses are the backbone; DASH shuttles cover short hops downtown and near campuses.",
        url: "https://www.metro.net",
      },
      {
        name: "Metrolink",
        photoQuery: "Metrolink train Union Station",
        kind: "Commuter rail",
        blurb: "Commuter rail for longer trips from Union Station.",
        url: "https://www.metrolinktrains.com",
      },
    ],
    passes: [
      {
        name: "TAP card",
        who: "Everyone",
        blurb: "The reloadable card for LA Metro and most local buses.",
        url: "https://www.taptogo.net",
      },
      {
        name: "Metro fares",
        who: "Everyone",
        blurb: "Current fares, passes and discounts straight from Metro.",
        url: "https://www.metro.net/riding/fares/",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Koreatown",
        photoQuery: "Koreatown Wilshire",
        budget: "cheap",
        blurb: "Late-night Korean barbecue and soups, plus cheaper lunch menus.",
      },
      {
        name: "San Gabriel Valley",
        photoQuery: "Alhambra California downtown",
        budget: "cheap",
        blurb: "Dumplings and regional Chinese food, famous across the country.",
      },
      {
        name: "Westwood and Santa Monica",
        photoQuery: "Santa Monica Pier",
        budget: "mid",
        blurb: "Student cafes and casual restaurants around UCLA.",
      },
      {
        name: "Downtown and Arts District",
        photoQuery: "Downtown Los Angeles skyline",
        budget: "mid",
        blurb: "A fast-growing food scene near USC and the rail lines.",
      },
      {
        name: "Beverly Hills and West Hollywood",
        photoQuery: "Rodeo Drive Beverly Hills",
        budget: "special",
        blurb: "For a very good night out.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/california/us-los-angeles/restaurants",
      starredUrl:
        "https://guide.michelin.com/en/us/california/us-los-angeles/restaurants/all-starred",
      bibUrl: "https://guide.michelin.com/us/en/california/us-los-angeles/restaurants/bib-gourmand",
      covered: true,
      note: "Michelin covers the whole California guide; the starred page lists every starred restaurant.",
    },
  },
  community: {
    offices: [
      {
        label: "UCLA: Dashew Center for International Students",
        url: "https://internationalcenter.ucla.edu",
        photoQuery: "Royce Hall Powell Library UCLA",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--ca--Los%20Angeles&source=GROUPS",
  },
  hoods: [
    {
      name: "Westwood",
      photoQuery: "Westwood Village",
      campuses: "UCLA",
      tags: ["walkable", "lively"],
      blurb: "Walkable to campus but busy, with some of the highest student rents in the city.",
      getting: "Walk, or buses on Wilshire and Sunset.",
    },
    {
      name: "University Park and Exposition Park",
      photoQuery: "Bovard Administration Building University of Southern California",
      campuses: "USC",
      tags: ["lively", "cheap"],
      blurb: "The USC district, with food on Figueroa and rail on the doorstep.",
      getting: "E Line to Expo Park/USC.",
    },
    {
      name: "Koreatown",
      photoQuery: "Koreatown Vermont Avenue Los Angeles",
      campuses: "Commute to both",
      tags: ["cheap", "lively"],
      blurb: "Dense, cheaper for the location and awake at all hours.",
      getting: "D Line.",
    },
    {
      name: "Santa Monica",
      photoQuery: "Santa Monica beach",
      campuses: "Santa Monica College, commute to UCLA",
      tags: ["quiet", "lively"],
      blurb: "Beach-side and calm; more expensive.",
      getting: "E Line and Big Blue Bus.",
    },
    {
      name: "Pasadena",
      photoQuery: "Pasadena City Hall",
      campuses: "Caltech, Pasadena City College",
      tags: ["quiet"],
      blurb: "Leafy and calmer, with the A Line into downtown.",
      getting: "A Line.",
    },
  ],
  essentials: [
    { label: "California DMV (ID and licence)", url: "https://www.dmv.ca.gov" },
    { label: "City of Los Angeles", url: "https://www.lacity.gov" },
  ],
  profile: {
    tagline:
      "Sun, sprawl and the screen industry, with beaches, mountains and every cuisine on Earth.",
    badges: ["Best for: entertainment, aerospace, health", "Weather: sunny and dry", "A car helps"],
    population: {
      value: 3898747,
      source: "US Census 2020",
      url: "https://www.census.gov/quickfacts/fact/table/losangelescitycalifornia/POP010220",
    },
    rent: {
      area: "Los Angeles-Long Beach-Glendale metro area",
      year: "FY2026",
      studio: 1863,
      oneBed: 2085,
      twoBed: 2601,
      source: "HUD FY2026 Fair Market Rents",
      url: "https://www.huduser.gov/portal/datasets/fmr.html",
    },
    climate: {
      station: "Downtown Los Angeles (USC)",
      highs: [68, 68, 70, 72, 74, 77, 82, 84, 83, 79, 73, 67],
      lows: [49, 50, 52, 55, 58, 61, 65, 65, 64, 60, 53, 48],
      snow: 0.0,
      rain: 14.2,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 10.25,
      source: "CDTFA (City of Los Angeles)",
      url: "https://www.cdtfa.ca.gov/taxes-and-fees/sales-use-tax-rates.htm",
    },
    incomeTax: {
      summary: "1% to 12.3%, plus 1% more on income over $1 million",
      source: "California Franchise Tax Board",
      url: "https://www.ftb.ca.gov/file/personal/tax-calculator-tables-rates.asp",
    },
    minWage: {
      amount: 18.42,
      since: "2026-07-01",
      source: "City of Los Angeles",
      url: "https://wagesla.lacity.gov",
    },
    fit: {
      good: [
        "You work in film, TV, music, games, aerospace or health",
        "You want sunshine nearly every day",
        "You love beaches, hiking and outdoor life",
        "You want huge communities from Asia and Latin America",
      ],
      think: [
        "Distances are big and traffic is heavy",
        "Living car-free works only near a Metro line",
        "Summer heat and wildfire smoke can hit inland areas",
        "Rent near the best campuses is high",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Pacific Time (PT)",
      },
      {
        label: "Airports",
        value: "LAX, Burbank (BUR) and Long Beach (LGB)",
      },
      {
        label: "Areas",
        value: "Downtown, the Westside, Hollywood, the Valley and the South Bay",
      },
      {
        label: "Nickname",
        value: "City of Angels",
      },
    ],
    careers: {
      industries: [
        "Film, TV and music",
        "Aerospace",
        "Health care",
        "Ports and logistics",
        "Games and tech",
      ],
      employers: [
        {
          label: "The Walt Disney Company",
          url: "https://www.disneycareers.com",
        },
        {
          label: "SpaceX",
          url: "https://www.spacex.com/careers/",
        },
        {
          label: "Snap",
          url: "https://www.snap.com/en-US/jobs",
        },
        {
          label: "Netflix",
          url: "https://jobs.netflix.com",
        },
      ],
      boards: [
        {
          label: "City of Los Angeles jobs",
          url: "https://www.governmentjobs.com/careers/lacity",
        },
        {
          label: "CalJOBS (State of California)",
          url: "https://www.caljobs.ca.gov",
        },
      ],
    },
    rules: [
      {
        title: "Know LA's renter protections",
        body: "The city's housing department explains rent limits on older buildings, just-cause eviction rules and relocation help.",
        url: "https://housing.lacity.gov/renter-protections-2",
      },
      {
        title: "Cannabis is legal at 21, with limits",
        body: "Adults 21 and over may buy it from licensed shops, but not use it in public. It is still illegal under federal law.",
        url: "https://cannabis.ca.gov",
      },
      {
        title: "Blue, black and green bins",
        body: "LA Sanitation collects recycling, trash and yard and food waste in separate bins.",
        url: "https://sanitation.lacity.gov",
      },
    ],
    news: [
      {
        label: "Los Angeles Times",
        kind: "Newspaper",
        url: "https://www.latimes.com",
      },
      {
        label: "LAist (KPCC)",
        kind: "Public radio",
        url: "https://laist.com",
      },
      {
        label: "KTLA 5",
        kind: "TV news",
        url: "https://ktla.com",
      },
    ],
    channels: [
      {
        owner: "City of Los Angeles",
        platform: "Instagram",
        url: "https://instagram.com/LACity",
      },
      {
        owner: "City of Los Angeles",
        platform: "YouTube",
        url: "https://www.youtube.com/@LACity",
      },
      {
        owner: "City of Los Angeles",
        platform: "X",
        url: "https://x.com/lacity",
      },
      {
        owner: "City of Los Angeles",
        platform: "Facebook",
        url: "https://facebook.com/LACity",
      },
      {
        owner: "LA Metro",
        platform: "Instagram",
        url: "https://www.instagram.com/metrolosangeles/",
      },
      {
        owner: "LA Metro",
        platform: "TikTok",
        url: "https://www.tiktok.com/@metrolosangeles",
      },
    ],
    safety: [
      {
        label: "MyLA311",
        url: "https://myla311.lacity.gov",
        note: "Non-emergency city help: bulky items, graffiti, potholes.",
      },
      {
        label: "NotifyLA",
        url: "https://emergency.lacity.gov/notifyla",
        note: "Free official alerts about wildfires, earthquakes and emergencies.",
      },
    ],
    firstWeek: [
      "Get a TAP card or add TAP to your phone for Metro",
      "Sign up for NotifyLA and learn your wildfire and earthquake plan",
      "Check how long your commute really takes at rush hour",
      "Keep sunscreen and water with you",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Hollywood Boulevard Walk of Fame",
      meet: "Santa Monica Pier",
      money: "Downtown Los Angeles skyline",
      careers: "Walt Disney Studios Burbank",
      rules: "Venice Canals Los Angeles",
      news: "Los Angeles City Hall",
      safety: "Griffith Observatory",
    },
  },
};
