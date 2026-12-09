import type { CityGuide } from "./types.js";

export const boston: CityGuide = {
  id: "boston",
  country: "us",
  checked: "2026-12-09",
  intro:
    "A compact, walkable city where most students ride the T. Neighbourhoods are small, so the line you live on matters more than the distance.",
  transit: {
    modes: [
      {
        name: "The T (MBTA subway)",
        photoQuery: "MBTA Orange Line train",
        kind: "Metro",
        blurb:
          "Four colour-coded lines meet downtown. Red reaches Cambridge and Harvard, Orange runs through Back Bay and Jamaica Plain, Blue goes to the airport, Green serves Fenway, Kenmore and Allston.",
        lines: [
          { name: "Red", color: "#da291c" },
          { name: "Orange", color: "#ed8b00" },
          { name: "Blue", color: "#003da5" },
          { name: "Green", color: "#00843d" },
          { name: "Silver (bus rapid transit)", color: "#7c878e" },
        ],
        url: "https://www.mbta.com/schedules/subway",
      },
      {
        name: "MBTA buses and commuter rail",
        kind: "Commuter rail",
        blurb: "Buses fill the gaps between lines; commuter rail reaches the suburbs.",
        url: "https://www.mbta.com",
      },
    ],
    passes: [
      {
        name: "CharlieCard and CharlieTicket",
        who: "Everyone",
        blurb: "The MBTA's reloadable card and paper ticket. Pay-per-ride is cheaper on a card.",
        url: "https://www.mbta.com/fares/charliecard",
      },
      {
        name: "Reduced fares",
        who: "Eligible riders",
        blurb: "The MBTA lists who qualifies for reduced fares and how to apply.",
        url: "https://www.mbta.com/fares/reduced",
      },
      {
        name: "All fares",
        who: "Everyone",
        blurb: "Current fares and passes straight from the MBTA.",
        url: "https://www.mbta.com/fares",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Chinatown",
        photoQuery: "Boston Chinatown gate Beach Street",
        budget: "cheap",
        blurb: "Noodles, dumplings and bakeries within a short ride of most campuses.",
      },
      {
        name: "Allston and Brighton",
        photoQuery: "Harvard Avenue Allston",
        budget: "cheap",
        blurb: "Student-priced eating along the Green Line, near BU.",
      },
      {
        name: "Central Square, Cambridge",
        photoQuery: "Central Square MBTA station Cambridge",
        budget: "mid",
        blurb: "A mix of cheap international food and sit-down places, on the Red Line.",
      },
      {
        name: "North End",
        photoQuery: "Paul Revere House",
        budget: "mid",
        blurb: "The old Italian quarter: a treat, not a weekly habit.",
      },
      {
        name: "Seaport and Back Bay",
        photoQuery: "Institute of Contemporary Art Boston",
        budget: "special",
        blurb: "Where families visit and tasting menus live.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/massachusetts/boston_2914838/restaurants",
      covered: true,
      note: "Boston joined the Michelin Guide in its 2025 Northeast Cities selection.",
    },
  },
  community: {
    offices: [
      {
        label: "Northeastern: Office of Global Services",
        url: "https://international.northeastern.edu/ogs/",
      },
      {
        label: "Boston University: ISSO",
        url: "https://www.bu.edu/isso/",
        photoQuery: "Boston University Mugar Library",
      },
      { label: "MIT: International Students Office", url: "https://iso.mit.edu" },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--ma--Boston&source=GROUPS",
  },
  hoods: [
    {
      name: "Fenway and Mission Hill",
      photoQuery: "Fenway Park",
      campuses: "Northeastern, Wentworth, Berklee",
      tags: ["lively", "walkable"],
      blurb: "Most walkable for Northeastern; the busiest and priciest block of student flats.",
      getting: "Walk, or Green Line (E) and Orange Line to campus.",
    },
    {
      name: "Allston and Brighton",
      photoQuery: "Union Square Allston",
      campuses: "Boston University, Boston College",
      tags: ["cheap", "lively"],
      blurb: "The classic first-year choice: lots of shared flats and cheap food.",
      getting: "Green Line (B, C) and the 66 and 57 buses.",
    },
    {
      name: "Cambridge: Kendall and Central",
      photoQuery: "Kendall Square",
      campuses: "MIT, Harvard",
      tags: ["walkable"],
      blurb: "Tech-heavy and compact, with the Red Line close at hand.",
      getting: "Red Line to Kendall/MIT, Central or Harvard.",
    },
    {
      name: "Somerville",
      photoQuery: "Davis Square Somerville",
      campuses: "Tufts, and commuters to Cambridge",
      tags: ["cheap", "lively"],
      blurb: "Squares with cafes and bars, usually a notch cheaper than Cambridge.",
      getting: "Red Line to Davis; the Green Line extension to Union Square and Medford.",
    },
    {
      name: "Jamaica Plain",
      photoQuery: "Jamaica Plain Boston Centre Street",
      campuses: "Commute to most campuses",
      tags: ["quiet", "cheap"],
      blurb: "Green and calmer, with more space for the money.",
      getting: "Orange Line to downtown and Back Bay.",
    },
  ],
  essentials: [
    {
      label: "Massachusetts RMV (ID and licence)",
      url: "https://www.mass.gov/orgs/registry-of-motor-vehicles",
    },
    { label: "City of Boston", url: "https://www.boston.gov" },
  ],
  profile: {
    tagline:
      "A walkable college town with world-class hospitals and labs, wrapped in New England seasons.",
    badges: [
      "Best for: biotech, health, education",
      "Winters: cold and snowy",
      "Students everywhere",
    ],
    population: {
      value: 675647,
      source: "US Census 2020",
      url: "https://www.census.gov/quickfacts/fact/table/bostoncitymassachusetts/POP010220",
    },
    rent: {
      area: "Boston-Cambridge-Quincy metro area",
      year: "FY2027",
      studio: 2440,
      oneBed: 2518,
      twoBed: 3008,
      source: "HUD FY2027 Fair Market Rents",
      url: "https://www.huduser.gov/datasets/fmr/fmr2027/summary?reporttype=hmfa&year=2027&hmfa=METRO14460MM1120",
    },
    climate: {
      station: "Logan Airport",
      highs: [37, 39, 46, 56, 66, 76, 82, 80, 73, 62, 52, 42],
      lows: [23, 25, 31, 41, 50, 60, 66, 65, 58, 48, 38, 29],
      snow: 49.2,
      rain: 43.6,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 6.25,
      source: "Massachusetts Department of Revenue",
      url: "https://www.mass.gov/orgs/massachusetts-department-of-revenue",
    },
    incomeTax: {
      summary: "5% flat, plus 4% more on income over about $1 million",
      source: "Massachusetts Department of Revenue",
      url: "https://www.mass.gov/info-details/massachusetts-tax-rates",
    },
    minWage: {
      amount: 15.0,
      since: "2023-01-01",
      source: "Mass.gov",
      url: "https://www.mass.gov/info-details/massachusetts-law-about-minimum-wage",
    },
    fit: {
      good: [
        "You want a city built for students: dozens of campuses",
        "You work in biotech, medicine, research or education",
        "You like walking and a compact city",
        "You enjoy four real seasons",
      ],
      think: [
        "Many leases start 1 September, so the hunt starts in spring",
        "Rents are among the highest in the US",
        "Winters are long, snowy and dark early",
        "The T can be slow and crowded at rush hour",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Eastern Time (ET)",
      },
      {
        label: "Airport",
        value: "Logan International (BOS), on the Blue Line",
      },
      {
        label: "Next door",
        value: "Cambridge, Somerville and Brookline",
      },
      {
        label: "Nickname",
        value: "Beantown",
      },
    ],
    careers: {
      industries: [
        "Biotech and life sciences",
        "Hospitals and health",
        "Higher education",
        "Finance",
        "Robotics",
      ],
      employers: [
        {
          label: "Google Cambridge",
          url: "https://www.google.com/about/careers/applications/",
        },
        {
          label: "Boston Children's Hospital",
          url: "https://www.childrenshospital.org/careers",
        },
        {
          label: "Moderna",
          url: "https://www.modernatx.com/en-US/careers",
        },
        {
          label: "Amazon",
          url: "https://www.amazon.jobs",
        },
      ],
      boards: [
        {
          label: "City of Boston jobs",
          url: "https://www.boston.gov/departments/human-resources",
        },
      ],
    },
    rules: [
      {
        title: "Broker fees: the hirer pays",
        body: "Since August 2025, Massachusetts law says the person who hires the broker pays the fee. A landlord's broker cannot bill you.",
        url: "https://www.boston.gov/departments/housing/office-housing-stability/broker-fees-3-things-know-about-new-law",
      },
      {
        title: "Help with a landlord problem",
        body: "The Office of Housing Stability helps renters with leases, repairs, deposits and eviction notices.",
        url: "https://www.boston.gov/departments/housing/office-housing-stability",
      },
      {
        title: "Cannabis is legal at 21, with limits",
        body: "Adults 21 and over may buy it from licensed shops, but not use it in public. It is still illegal under federal law.",
        url: "https://masscannabiscontrol.com",
      },
      {
        title: "Snow emergencies move cars",
        body: "When the city declares a snow emergency, cars on main roads are towed. Check the parking rules before a storm.",
        url: "https://www.boston.gov/departments/311/snow-emergency-parking",
      },
      {
        title: "Recycling day matters",
        body: "Recycling goes out on your street's collection day, loose and not in plastic bags.",
        url: "https://www.boston.gov/departments/public-works/recycling-boston",
      },
    ],
    news: [
      {
        label: "The Boston Globe",
        kind: "Newspaper",
        url: "https://www.bostonglobe.com",
      },
      {
        label: "WBUR",
        kind: "Public radio",
        url: "https://www.wbur.org",
      },
      {
        label: "GBH News",
        kind: "Public radio",
        url: "https://www.wgbh.org/news",
      },
    ],
    channels: [
      {
        owner: "City of Boston",
        platform: "YouTube",
        url: "https://www.youtube.com/user/cityofboston",
      },
      {
        owner: "MBTA",
        platform: "Instagram",
        url: "https://www.instagram.com/thembta/",
      },
      {
        owner: "MBTA",
        platform: "X",
        url: "https://twitter.com/MBTA",
      },
      {
        owner: "MBTA",
        platform: "TikTok",
        url: "https://www.tiktok.com/@thembta",
      },
      {
        owner: "MBTA",
        platform: "YouTube",
        url: "https://www.youtube.com/@thembta",
      },
    ],
    safety: [
      {
        label: "BOS:311",
        url: "https://www.boston.gov/departments/boston-311",
        note: "Non-emergency city help: potholes, trash, noise, heat.",
      },
      {
        label: "Boston emergency alerts",
        url: "https://www.boston.gov/emergency-alerts",
        note: "Free official alerts about storms, snow emergencies and outages.",
      },
    ],
    firstWeek: [
      "Get a CharlieCard for the T, or tap a contactless card",
      "Sign up for Boston emergency alerts before the first snow",
      "Learn your street's trash and recycling day",
      "Buy proper winter boots before December",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Boston Public Garden swan boats",
      meet: "Acorn Street Beacon Hill",
      money: "Boston Financial District skyline from Harbor",
      careers: "Kendall Square Cambridge",
      rules: "Boston triple-decker houses Dorchester",
      news: "Boston Public Library McKim Building",
      safety: "Massachusetts General Hospital Bulfinch Building",
    },
  },
};
