import type { CityGuide } from "./types.js";

export const newYork: CityGuide = {
  id: "new-york",
  country: "us",
  checked: "2026-12-09",
  intro:
    "The subway runs all day and night, so most students pick a borough by commute and rent. Trains matter more than distance.",
  transit: {
    modes: [
      {
        name: "NYC Subway",
        photoQuery: "New York City Subway R160 train",
        kind: "Metro",
        blurb:
          "Numbered and lettered lines cover Manhattan, Brooklyn, Queens and the Bronx. Express and local trains share some tracks, so read the signs before boarding.",
        lines: [
          { name: "1 2 3", color: "#ee352e" },
          { name: "4 5 6", color: "#00933c" },
          { name: "7", color: "#b933ad" },
          { name: "A C E", color: "#0039a6" },
          { name: "B D F M", color: "#ff6319" },
          { name: "G", color: "#6cbe45" },
          { name: "J Z", color: "#996633" },
          { name: "L", color: "#a7a9ac" },
          { name: "N Q R W", color: "#fccc0a" },
        ],
        url: "https://www.mta.info",
      },
      {
        name: "MTA buses",
        photoQuery: "MTA New York City bus",
        kind: "Bus",
        blurb:
          "Buses fill the gaps the subway leaves, especially across town and in outer boroughs.",
        url: "https://www.mta.info",
      },
      {
        name: "PATH to New Jersey",
        photoQuery: "PATH train Jersey City",
        kind: "Metro",
        blurb:
          "The train to Jersey City and Hoboken, a cheaper-rent option for Manhattan commuters.",
        url: "https://www.panynj.gov/path/en/index.html",
      },
    ],
    passes: [
      {
        name: "OMNY tap-to-pay",
        who: "Everyone",
        blurb: "Tap a contactless card or phone at the turnstile. OMNY explains its fare capping.",
        url: "https://omny.info",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Jackson Heights and Flushing, Queens",
        photoQuery: "Jackson Heights 74th Street",
        budget: "cheap",
        blurb: "Some of the best cheap regional food in the country, a subway ride from campus.",
      },
      {
        name: "Chinatown and the East Village",
        photoQuery: "Chinatown Manhattan Mott Street",
        budget: "cheap",
        blurb: "Dumplings, noodles and ramen at student prices.",
      },
      {
        name: "Brooklyn: Williamsburg and Bushwick",
        photoQuery: "Domino Sugar Refinery Williamsburg",
        budget: "mid",
        blurb: "Cafes, pizza and neighbourhood restaurants.",
      },
      {
        name: "West Village and SoHo",
        photoQuery: "SoHo cast iron architecture",
        budget: "special",
        blurb: "Celebration dinners and tasting menus.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/new-york-state/new-york/restaurants",
      starredUrl:
        "https://guide.michelin.com/us/en/new-york-state/new-york/restaurants/all-starred",
      bibUrl: "https://guide.michelin.com/us/en/new-york-state/new-york/restaurants/bib-gourmand",
      covered: true,
      note: "The Bib Gourmand list is the Michelin Guide's good-value picks.",
    },
  },
  community: {
    offices: [
      {
        label: "Columbia: ISSO",
        url: "https://isso.columbia.edu",
        photoQuery: "Low Memorial Library Columbia University",
      },
      {
        label: "NYU: Office of Global Services",
        url: "https://www.nyu.edu/students/student-information-and-resources/student-community-life/office-of-global-services.html",
        photoQuery: "Washington Square Park",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--ny--New%20York&source=GROUPS",
  },
  hoods: [
    {
      name: "Morningside Heights and Harlem",
      photoQuery: "Morningside Park Manhattan",
      campuses: "Columbia, City College",
      tags: ["walkable", "lively"],
      blurb: "A campus neighbourhood on the 1 line with cheaper rent as you go north.",
      getting: "1 train, or walk.",
    },
    {
      name: "Greenwich Village and East Village",
      photoQuery: "Washington Square Arch",
      campuses: "NYU, The New School",
      tags: ["lively", "walkable"],
      blurb: "The most central and the priciest option; everything is a walk away.",
      getting: "Many lines meet at Union Square and West 4th.",
    },
    {
      name: "Astoria and Long Island City, Queens",
      photoQuery: "Astoria Park Queens",
      campuses: "Commute to Manhattan campuses",
      tags: ["cheap", "lively"],
      blurb: "Good food and lower rent than Manhattan, with a short ride into town.",
      getting: "N, W, R, 7 and E, M trains.",
    },
    {
      name: "Brooklyn",
      photoQuery: "Brooklyn Bridge Park",
      campuses: "Pratt, NYU Tandon, commuters",
      tags: ["cheap", "lively"],
      blurb: "Many neighbourhoods; pick by the line, not the name.",
      getting: "L, G, A, C, F and R trains.",
    },
    {
      name: "Jersey City",
      photoQuery: "Jersey City Exchange Place skyline",
      campuses: "Commute to Manhattan",
      tags: ["cheap", "quiet"],
      blurb: "Across the river and often cheaper; check the PATH route to your campus.",
      getting: "PATH trains.",
    },
  ],
  essentials: [
    { label: "New York State DMV (ID and licence)", url: "https://dmv.ny.gov" },
    { label: "City of New York", url: "https://www.nyc.gov" },
  ],
  profile: {
    tagline:
      "Eight million people, a subway that never sleeps and a job market that rewards hustle.",
    badges: [
      "Best for: finance, media, tech, health",
      "Winters: cold, some snow",
      "Live without a car",
    ],
    population: {
      value: 8804190,
      source: "US Census 2020",
      url: "https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/POP010220",
    },
    rent: {
      area: "New York, NY metro area",
      year: "FY2027",
      studio: 2593,
      oneBed: 2729,
      twoBed: 2971,
      source: "HUD FY2027 Fair Market Rents",
      url: "https://www.huduser.gov/datasets/fmr/fmr2027/summary?reporttype=hmfa&year=2027&hmfa=METRO35620MM5600",
    },
    climate: {
      station: "Central Park",
      highs: [40, 42, 50, 62, 71, 80, 85, 83, 76, 64, 54, 44],
      lows: [28, 30, 36, 46, 55, 64, 70, 69, 62, 51, 42, 34],
      snow: 29.8,
      rain: 49.5,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 8.875,
      source: "NY State Department of Taxation",
      url: "https://www.tax.ny.gov/bus/st/rates.htm",
    },
    incomeTax: {
      summary: "State 4% to 10.9%, plus New York City tax of 3.078% to 3.876%",
      source: "NY State Department of Taxation",
      url: "https://www.tax.ny.gov/pit/file/tax_tables.htm",
    },
    minWage: {
      amount: 17.0,
      since: "2026-01-01",
      source: "NY State Department of Labor",
      url: "https://dol.ny.gov/minimum-wage-0",
    },
    fit: {
      good: [
        "You want to live without a car: trains run all night",
        "You work in finance, media, fashion, tech or health care",
        "You want food and people from every country on one train line",
        "You like walking, late nights and a fast pace",
      ],
      think: [
        "Rent is the highest in the US, so most students share",
        "Flats are small and many buildings have no lift",
        "Winters are cold and summers are humid",
        "Landlords often ask for proof of income or a guarantor",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Eastern Time (ET)",
      },
      {
        label: "Airports",
        value: "JFK, LaGuardia (LGA) and Newark (EWR) in New Jersey",
      },
      {
        label: "Boroughs",
        value: "Manhattan, Brooklyn, Queens, the Bronx and Staten Island",
      },
      {
        label: "Nickname",
        value: "The Big Apple",
      },
    ],
    careers: {
      industries: ["Finance", "Media and advertising", "Tech", "Health care", "Fashion"],
      employers: [
        {
          label: "JPMorganChase",
          url: "https://www.jpmorganchase.com/careers",
        },
        {
          label: "Goldman Sachs",
          url: "https://www.goldmansachs.com/careers/",
        },
        {
          label: "Google New York",
          url: "https://www.google.com/about/careers/applications/",
        },
        {
          label: "Mount Sinai",
          url: "https://careers.mountsinai.org",
        },
        {
          label: "NYC Health + Hospitals",
          url: "https://www.nychealthandhospitals.org",
        },
      ],
      boards: [
        {
          label: "NYC Jobs (city government)",
          url: "https://cityjobs.nyc.gov",
        },
      ],
    },
    rules: [
      {
        title: "Broker fees: the hirer pays",
        body: "Under the FARE Act, in force since June 2025, a broker the landlord hired is paid by the landlord, not by you.",
        url: "https://www.nyc.gov/site/dca/about/FAQ-Broker-Fees.page",
      },
      {
        title: "Heat and repairs are your right",
        body: "Landlords must provide heat in the cold months and fix problems. HPD explains your rights and how to complain.",
        url: "https://www.nyc.gov/site/hpd/services-and-information/tenants-rights-and-responsibilities.page",
      },
      {
        title: "Get IDNYC, free",
        body: "The city's free photo ID is open to residents 10 and older whatever their immigration status, and comes with museum and library perks.",
        url: "https://www.nyc.gov/site/idnyc/index.page",
      },
      {
        title: "Cannabis is legal at 21, with limits",
        body: "Adults 21 and over may use it, but not where smoking is banned. It is still illegal under federal law, which can matter for visas.",
        url: "https://cannabis.ny.gov",
      },
      {
        title: "Sort recycling and food scraps",
        body: "Recycling is required, and food scraps go in a separate brown bin for composting. The sanitation department explains what goes where.",
        url: "https://www.nyc.gov/site/dsny/index.page",
      },
    ],
    news: [
      {
        label: "The New York Times",
        kind: "Newspaper",
        url: "https://www.nytimes.com",
      },
      {
        label: "Gothamist (WNYC)",
        kind: "Public radio",
        url: "https://gothamist.com",
      },
      {
        label: "NY1",
        kind: "TV news",
        url: "https://ny1.com",
      },
      {
        label: "amNY",
        kind: "Local news site",
        url: "https://www.amny.com",
      },
    ],
    channels: [
      {
        owner: "NYC Government",
        platform: "Instagram",
        url: "https://www.instagram.com/nycgov",
      },
      {
        owner: "NYC Government",
        platform: "Facebook",
        url: "https://www.facebook.com/NYCGov/",
      },
      {
        owner: "NYC Mayor's Office",
        platform: "YouTube",
        url: "https://www.youtube.com/nycmayorsoffice",
      },
      {
        owner: "NYC Emergency Management",
        platform: "X",
        url: "https://x.com/nycemergencymgt",
      },
      {
        owner: "NYC 311",
        platform: "Instagram",
        url: "https://www.instagram.com/nyc311",
      },
      {
        owner: "MTA",
        platform: "Instagram",
        url: "https://www.instagram.com/mta",
      },
    ],
    safety: [
      {
        label: "NYC 311",
        url: "https://portal.311.nyc.gov",
        note: "Non-emergency city help: noise, heat, repairs, lost property.",
      },
      {
        label: "Notify NYC alerts",
        url: "https://a858-nycnotify.nyc.gov/notifynyc/",
        note: "Free official texts and emails about storms, outages and emergencies.",
      },
      {
        label: "NYC Health + Hospitals",
        url: "https://www.nychealthandhospitals.org",
        note: "The city's public hospitals and clinics.",
      },
    ],
    firstWeek: [
      "Tap in on the subway with a contactless card or phone (OMNY)",
      "Apply for a free IDNYC card",
      "Sign up for Notify NYC alerts",
      "Save 311 for anything that is not an emergency",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Flatiron Building Madison Square",
      meet: "Bow Bridge Central Park",
      money: "New York Stock Exchange Wall Street facade",
      careers: "Hudson Yards Vessel",
      rules: "Brooklyn brownstones Park Slope",
      news: "New York Times Building Eighth Avenue",
      safety: "FDNY fire engine Manhattan",
    },
  },
};
