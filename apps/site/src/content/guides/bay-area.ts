import type { CityGuide } from "./types.js";

export const bayArea: CityGuide = {
  id: "bay-area",
  country: "us",
  checked: "2026-12-09",
  intro:
    "Several cities, not one. Pick your campus first, then choose the train or bus line that connects home to it, because a Clipper card works on most of them.",
  transit: {
    modes: [
      {
        name: "BART",
        photoQuery: "BART train",
        kind: "Metro",
        blurb:
          "Regional trains between San Francisco, Oakland, Berkeley and the East Bay and down the peninsula to the airport.",
        lines: [
          { name: "Yellow", color: "#ffe800" },
          { name: "Red", color: "#ed1c24" },
          { name: "Blue", color: "#00aeef" },
          { name: "Green", color: "#00a651" },
          { name: "Orange", color: "#f7941d" },
        ],
        url: "https://www.bart.gov",
      },
      {
        name: "Muni",
        photoQuery: "Muni Metro train",
        kind: "Light rail",
        blurb: "San Francisco's buses, Metro light rail, historic streetcars and cable cars.",
        url: "https://www.sfmta.com",
      },
      {
        name: "Caltrain",
        photoQuery: "Caltrain train",
        kind: "Commuter rail",
        blurb:
          "Commuter rail from San Francisco to San Jose along the peninsula, with stops by Stanford.",
        url: "https://www.caltrain.com",
      },
      {
        name: "VTA",
        photoQuery: "VTA light rail train",
        kind: "Light rail",
        blurb: "Buses and light rail in San Jose and Silicon Valley.",
        url: "https://www.vta.org",
      },
    ],
    passes: [
      {
        name: "Clipper card",
        who: "Everyone",
        blurb: "The reloadable card most Bay Area transit accepts.",
        url: "https://www.clippercard.com",
      },
      {
        name: "BART tickets and discounts",
        who: "Everyone",
        blurb: "BART's own page on tickets, fares and discounts.",
        url: "https://www.bart.gov/tickets",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Berkeley: Telegraph and Shattuck",
        photoQuery: "Telegraph Avenue Berkeley",
        budget: "cheap",
        blurb: "Student-priced eating around campus, with good coffee on the side.",
      },
      {
        name: "San Jose: Japantown and Santana Row area",
        photoQuery: "Japantown San Jose",
        budget: "mid",
        blurb: "A mix of old Japantown places and newer sit-down restaurants.",
      },
      {
        name: "San Francisco: the Mission and the Sunset",
        photoQuery: "Mission Dolores Park",
        budget: "cheap",
        blurb: "Burritos, bakeries and cheap regional food on the way to everywhere.",
      },
      {
        name: "Oakland: Temescal and Lake Merritt",
        photoQuery: "Lake Merritt Oakland",
        budget: "mid",
        blurb: "Neighbourhood restaurants and an excellent mix of cuisines.",
      },
      {
        name: "San Francisco: downtown and North Beach",
        photoQuery: "Coit Tower",
        budget: "special",
        blurb: "A celebration dinner or an old-school Italian night.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/california/san-francisco/restaurants",
      starredUrl:
        "https://guide.michelin.com/us/en/california/san-francisco/restaurants/all-starred",
      bibUrl: "https://guide.michelin.com/us/en/california/san-francisco/restaurants/bib-gourmand",
      covered: true,
      note: "The guide covers the Bay Area under San Francisco; the starred page lists every starred restaurant.",
    },
  },
  community: {
    offices: [
      {
        label: "UC Berkeley: International Office",
        url: "https://internationaloffice.berkeley.edu",
        photoQuery: "Doe Library Berkeley",
      },
      {
        label: "Stanford: Bechtel International Center",
        url: "https://bechtel.stanford.edu",
        photoQuery: "Hoover Tower Stanford",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--ca--San%20Francisco&source=GROUPS",
  },
  hoods: [
    {
      name: "Berkeley",
      photoQuery: "Sather Gate Berkeley",
      campuses: "UC Berkeley",
      tags: ["lively", "walkable"],
      blurb:
        "A true college town. Rent near campus is high, so many students go a few BART stops out.",
      getting: "BART to Downtown Berkeley.",
    },
    {
      name: "San Jose",
      photoQuery: "Tower Hall San Jose State University",
      campuses: "San Jose State",
      tags: ["cheap", "lively"],
      blurb: "More room for the money than the city; downtown is a short walk from campus.",
      getting: "VTA light rail and Caltrain.",
    },
    {
      name: "Palo Alto and Mountain View",
      photoQuery: "University Avenue Palo Alto",
      campuses: "Stanford, tech campuses",
      tags: ["quiet"],
      blurb: "Pricey and calm, with Caltrain nearby.",
      getting: "Caltrain and bikes.",
    },
    {
      name: "Oakland",
      photoQuery: "Oakland City Hall California",
      campuses: "Commute to Berkeley and San Francisco",
      tags: ["cheap", "lively"],
      blurb: "Often cheaper than San Francisco and one BART ride away.",
      getting: "BART from Lake Merritt or 19th Street.",
    },
    {
      name: "San Francisco: Sunset and Richmond",
      photoQuery: "Ocean Beach Sunset District",
      campuses: "USF, UCSF, SF State",
      tags: ["quiet", "cheap"],
      blurb: "Foggy and calm neighbourhoods, a bus or Muni ride from campus.",
      getting: "Muni.",
    },
  ],
  essentials: [
    { label: "California DMV (ID and licence)", url: "https://www.dmv.ca.gov" },
    { label: "City and County of San Francisco", url: "https://www.sf.gov" },
  ],
  profile: {
    tagline:
      "The tech world's front porch: mild weather, big salaries and some of the priciest rent anywhere.",
    badges: ["Best for: tech, AI, startups", "Weather: mild all year", "Pricey but well paid"],
    population: {
      value: 873965,
      source: "US Census 2020 (San Francisco)",
      url: "https://www.census.gov/quickfacts/fact/table/sanfranciscocitycalifornia/POP010220",
    },
    rent: {
      area: "San Francisco metro area (Marin, San Francisco, San Mateo)",
      year: "FY2027",
      studio: 2574,
      oneBed: 3003,
      twoBed: 3697,
      source: "HUD FY2027 Fair Market Rents",
      url: "https://www.huduser.gov/datasets/fmr/fmr2027/summary?reporttype=hmfa&year=2027&hmfa=METRO41860MM7360",
    },
    climate: {
      station: "Downtown San Francisco",
      highs: [58, 60, 62, 63, 64, 66, 66, 68, 70, 70, 64, 58],
      lows: [47, 48, 49, 50, 51, 53, 54, 56, 56, 54, 51, 47],
      snow: 0.0,
      rain: 22.9,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 8.625,
      source: "CDTFA (San Francisco)",
      url: "https://www.cdtfa.ca.gov/taxes-and-fees/sales-use-tax-rates.htm",
    },
    incomeTax: {
      summary: "1% to 12.3%, plus 1% more on income over $1 million",
      source: "California Franchise Tax Board",
      url: "https://www.ftb.ca.gov/file/personal/tax-calculator-tables-rates.asp",
    },
    minWage: {
      amount: 19.61,
      since: "2026-07-01",
      source: "City of San Francisco",
      url: "https://www.sf.gov/information--minimum-wage-ordinance",
    },
    fit: {
      good: [
        "You want to work in tech, AI or a startup",
        "You like mild weather all year, with no snow",
        "You love hiking, coast and bay views",
        "You want a big, long-settled international community",
      ],
      think: [
        "Rent is among the highest in the US",
        "Campuses and offices are spread out across the region",
        "Summer is foggy and cool in San Francisco",
        "Car break-ins are common: leave nothing in sight",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Pacific Time (PT)",
      },
      {
        label: "Airports",
        value: "SFO, Oakland (OAK) and San Jose (SJC)",
      },
      {
        label: "Main cities",
        value: "San Francisco, Oakland, Berkeley, San Jose and Palo Alto",
      },
      {
        label: "Nickname",
        value: "The Bay",
      },
    ],
    careers: {
      industries: [
        "Software and AI",
        "Hardware and chips",
        "Startups and venture capital",
        "Biotech",
        "Health care",
      ],
      employers: [
        {
          label: "Apple",
          url: "https://jobs.apple.com",
        },
        {
          label: "Google",
          url: "https://www.google.com/about/careers/applications/",
        },
        {
          label: "NVIDIA",
          url: "https://www.nvidia.com/en-us/about-nvidia/careers/",
        },
        {
          label: "Salesforce",
          url: "https://careers.salesforce.com",
        },
        {
          label: "Netflix",
          url: "https://jobs.netflix.com",
        },
      ],
      boards: [
        {
          label: "City and County of San Francisco jobs",
          url: "https://careers.sf.gov",
        },
        {
          label: "CalJOBS (State of California)",
          url: "https://www.caljobs.ca.gov",
        },
      ],
    },
    rules: [
      {
        title: "Rent control covers many older buildings",
        body: "San Francisco's Rent Board explains which homes are covered, rent increase limits and eviction rules.",
        url: "https://www.sf.gov/departments/rent-board",
      },
      {
        title: "Cannabis is legal at 21, with limits",
        body: "Adults 21 and over may buy it from licensed shops, but not use it in public. It is still illegal under federal law.",
        url: "https://cannabis.ca.gov",
      },
      {
        title: "Three bins: blue, green, black",
        body: "San Francisco requires recycling (blue), compost (green) and landfill (black) to be sorted.",
        url: "https://www.sfenvironment.org",
      },
    ],
    news: [
      {
        label: "San Francisco Chronicle",
        kind: "Newspaper",
        url: "https://www.sfchronicle.com",
      },
      {
        label: "KQED",
        kind: "Public radio",
        url: "https://www.kqed.org",
      },
      {
        label: "The Mercury News",
        kind: "Newspaper",
        url: "https://www.mercurynews.com",
      },
      {
        label: "The San Francisco Standard",
        kind: "Local news site",
        url: "https://sfstandard.com",
      },
    ],
    channels: [
      {
        owner: "City of San Francisco",
        platform: "Instagram",
        url: "https://www.instagram.com/sfgov",
      },
      {
        owner: "City of San Francisco",
        platform: "Facebook",
        url: "https://www.facebook.com/SF",
      },
      {
        owner: "City of San Francisco",
        platform: "X",
        url: "https://x.com/sfgov",
      },
      {
        owner: "BART",
        platform: "Instagram",
        url: "https://www.instagram.com/sfbayarearapidtransit/",
      },
      {
        owner: "BART",
        platform: "YouTube",
        url: "https://www.youtube.com/bartable",
      },
      {
        owner: "BART",
        platform: "TikTok",
        url: "https://www.tiktok.com/@sfbart",
      },
    ],
    safety: [
      {
        label: "SF 311",
        url: "https://www.sf.gov/departments/311-customer-service-center",
        note: "Non-emergency city help.",
      },
      {
        label: "AlertSF",
        url: "https://www.alertsf.org",
        note: "Free official texts about earthquakes, fires and emergencies.",
      },
    ],
    firstWeek: [
      "Add a Clipper card to your phone's wallet",
      "Sign up for AlertSF and learn what to do in an earthquake",
      "Pack a warm layer: summer evenings are cold",
      "Never leave bags visible in a parked car",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Painted Ladies Alamo Square",
      meet: "Lombard Street San Francisco",
      money: "Salesforce Tower San Francisco",
      careers: "Apple Park Cupertino aerial",
      rules: "San Francisco Victorian houses Haight-Ashbury",
      news: "Ferry Building San Francisco",
      safety: "San Francisco cable car Powell Street",
    },
  },
};
