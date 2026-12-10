import type { CityGuide } from "./types.js";

export const chicago: CityGuide = {
  id: "chicago",
  country: "us",
  checked: "2026-12-09",
  intro:
    "A big city on a grid that is easy to learn. The 'L' trains meet in the Loop, and many campuses give students a transit pass.",
  transit: {
    modes: [
      {
        name: "CTA 'L' trains",
        photoQuery: "Chicago Brown Line train elevated Loop",
        kind: "Metro",
        blurb:
          "Eight colour-named lines. Red and Blue run all night; Brown, Purple and Pink reach neighbourhoods near the lakefront and the north side.",
        lines: [
          { name: "Red", color: "#c60c30" },
          { name: "Blue", color: "#00a1de" },
          { name: "Brown", color: "#62361b" },
          { name: "Green", color: "#009b3a" },
          { name: "Orange", color: "#f9461c" },
          { name: "Pink", color: "#e27ea6" },
          { name: "Purple", color: "#522398" },
          { name: "Yellow", color: "#f9e300" },
        ],
        url: "https://www.transitchicago.com",
      },
      {
        name: "CTA buses",
        photoQuery: "CTA bus Chicago",
        kind: "Bus",
        blurb: "Frequent buses run along most main streets and fill the gaps between 'L' lines.",
        url: "https://www.transitchicago.com",
      },
      {
        name: "Metra",
        photoQuery: "Metra train Union Station Chicago",
        kind: "Commuter rail",
        blurb: "Commuter rail to the suburbs, including Evanston and Hyde Park.",
        url: "https://metrarail.com",
      },
    ],
    passes: [
      {
        name: "Ventra card and app",
        who: "Everyone",
        blurb: "The fare system for CTA and Pace buses.",
        url: "https://www.ventrachicago.com",
      },
      {
        name: "U-Pass",
        who: "Students at participating schools",
        blurb: "CTA lists which schools take part and how the pass works.",
        url: "https://www.transitchicago.com/upass/",
      },
      {
        name: "CTA fares",
        who: "Everyone",
        blurb: "Current fares and passes straight from the CTA.",
        url: "https://www.transitchicago.com/fares/",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Chinatown and Bridgeport",
        photoQuery: "Chinatown Gate Wentworth",
        budget: "cheap",
        blurb: "Dim sum and noodles at Red Line prices.",
      },
      {
        name: "Devon Avenue, West Rogers Park",
        photoQuery: "Devon Avenue Chicago shops",
        budget: "cheap",
        blurb: "South Asian grocers and restaurants, a long-time student favourite.",
      },
      {
        name: "Pilsen and Little Village",
        photoQuery: "Pilsen mural",
        budget: "cheap",
        blurb: "Mexican bakeries, taquerias and murals.",
      },
      {
        name: "Wicker Park and Logan Square",
        photoQuery: "Wicker Park",
        budget: "mid",
        blurb: "Chef-led neighbourhood restaurants and cafes on the Blue Line.",
      },
      {
        name: "West Loop and River North",
        photoQuery: "Chicago River skyline",
        budget: "special",
        blurb: "Restaurant Row, with plenty of starred names.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/illinois/chicago/restaurants",
      starredUrl: "https://guide.michelin.com/us/en/illinois/chicago/restaurants/all-starred",
      bibUrl: "https://guide.michelin.com/us/en/illinois/chicago/restaurants/bib-gourmand",
      covered: true,
      note: "Chicago has long been in the Michelin Guide; the Bib Gourmand list is the good-value end.",
    },
  },
  community: {
    offices: [
      {
        label: "University of Chicago: Office of International Affairs",
        url: "https://global.uchicago.edu",
        photoQuery: "Rockefeller Chapel University of Chicago",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--il--Chicago&source=GROUPS",
  },
  hoods: [
    {
      name: "Hyde Park",
      photoQuery: "Robie House",
      campuses: "University of Chicago",
      tags: ["quiet", "walkable"],
      blurb: "A leafy campus neighbourhood on the south side with its own shops and cafes.",
      getting: "Metra Electric, the 6 and 55 buses.",
    },
    {
      name: "Lincoln Park and Lakeview",
      photoQuery: "Lincoln Park Conservatory",
      campuses: "DePaul, Loyola commuters",
      tags: ["lively", "walkable"],
      blurb: "Bars, cafes and a lakeside park, with the Brown and Red Lines.",
      getting: "Brown, Red and Purple Lines.",
    },
    {
      name: "The Loop and South Loop",
      photoQuery: "Chicago Loop skyline",
      campuses: "Columbia College, Roosevelt, DePaul Loop",
      tags: ["walkable", "lively"],
      blurb: "Downtown with every line; fine for city life, quiet on weekends.",
      getting: "All 'L' lines meet here.",
    },
    {
      name: "Rogers Park",
      photoQuery: "Rogers Park beach",
      campuses: "Loyola University Chicago",
      tags: ["cheap", "lively"],
      blurb: "Lakefront, diverse and cheaper, at the north end of the Red Line.",
      getting: "Red Line to Loyola.",
    },
    {
      name: "Evanston",
      photoQuery: "Evanston lakefront",
      campuses: "Northwestern",
      tags: ["quiet", "walkable"],
      blurb: "A separate college town just north of the city.",
      getting: "Purple Line and Metra.",
    },
  ],
  essentials: [
    { label: "Illinois Secretary of State (ID and licence)", url: "https://www.ilsos.gov" },
    { label: "City of Chicago", url: "https://www.chicago.gov" },
  ],
  profile: {
    tagline: "Big-city life at a friendlier price: great trains, a lakefront and a famous skyline.",
    badges: ["Best for: finance, trading, health", "Winters: cold and windy", "Live without a car"],
    population: {
      value: 2746388,
      source: "US Census 2020",
      url: "https://www.census.gov/quickfacts/fact/table/chicagocityillinois/POP010220",
    },
    rent: {
      area: "ZIP 60637, Hyde Park (near UChicago)",
      year: "FY2027",
      studio: 1450,
      oneBed: 1540,
      twoBed: 1740,
      source: "HUD FY2027 Fair Market Rents (Small Area)",
      url: "https://www.huduser.gov/datasets/fmr/fmr2027/summary?reporttype=hmfa&year=2027&hmfa=METRO16980M16980",
    },
    climate: {
      station: "O'Hare Airport",
      highs: [32, 36, 47, 59, 70, 80, 84, 82, 76, 63, 48, 37],
      lows: [19, 22, 31, 40, 51, 61, 66, 65, 57, 45, 34, 24],
      snow: 38.4,
      rain: 37.9,
      source: "NOAA 1991-2020 normals",
      url: "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals",
    },
    salesTax: {
      rate: 10.25,
      source: "City of Chicago Department of Finance",
      url: "https://www.chicago.gov/city/en/depts/fin/supp_info/revenue/tax_list.html",
    },
    incomeTax: {
      summary: "4.95% flat",
      source: "Illinois Department of Revenue",
      url: "https://tax.illinois.gov/research/taxrates/income.html",
    },
    minWage: {
      amount: 17.05,
      since: "2026-07-01",
      source: "City of Chicago",
      url: "https://www.chicago.gov/city/en/depts/bacp/supp_info/minimumwageinformation.html",
    },
    fit: {
      good: [
        "You want a big city with lower rent than the coasts",
        "You work in finance, trading, consulting or health",
        "You can live without a car near the L",
        "You like summer festivals and a lakefront",
      ],
      think: [
        "Winters are long, cold and windy",
        "Safety differs a lot by neighbourhood, so check before you sign",
        "Sales tax is among the highest in the US",
        "Some L stations have no lift",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "Central Time (CT)",
      },
      {
        label: "Airports",
        value: "O'Hare (ORD) and Midway (MDW), both on the L",
      },
      {
        label: "Sides",
        value: "The Loop, North Side, South Side and West Side",
      },
      {
        label: "Nickname",
        value: "The Windy City",
      },
    ],
    careers: {
      industries: [
        "Finance and trading",
        "Consulting",
        "Health care",
        "Food and consumer goods",
        "Logistics",
      ],
      employers: [
        {
          label: "Abbott",
          url: "https://www.abbott.com/careers.html",
        },
        {
          label: "Google Chicago",
          url: "https://www.google.com/about/careers/applications/",
        },
        {
          label: "Amazon",
          url: "https://www.amazon.jobs",
        },
      ],
      boards: [
        {
          label: "Illinois JobLink (State of Illinois)",
          url: "https://illinoisjoblink.illinois.gov",
        },
        {
          label: "City of Chicago jobs",
          url: "https://www.chicago.gov/city/en/depts/dhr.html",
        },
      ],
    },
    rules: [
      {
        title: "Know your renter rights",
        body: "The city's housing department explains leases, deposits, repairs and Chicago's renter ordinance.",
        url: "https://www.chicago.gov/city/en/depts/doh/provdrs/renters.html",
      },
      {
        title: "Cannabis is legal at 21, with limits",
        body: "Adults 21 and over may buy it from licensed shops, but not use it in public. It is still illegal under federal law.",
        url: "https://cannabis.illinois.gov",
      },
      {
        title: "Winter parking bans",
        body: "From 1 December some main streets ban overnight parking, and cars are towed after snow. Check the signs.",
        url: "https://www.chicago.gov/city/en/depts/streets/provdrs/traffic/svcs/winter-snow-parking-restrictions.html",
      },
      {
        title: "Blue cart recycling",
        body: "Recycling goes loose in the blue cart, not in plastic bags.",
        url: "https://www.chicago.gov/city/en/sites/chicago-recycles/home.html",
      },
    ],
    news: [
      {
        label: "Chicago Tribune",
        kind: "Newspaper",
        url: "https://www.chicagotribune.com",
      },
      {
        label: "Chicago Sun-Times",
        kind: "Newspaper",
        url: "https://chicago.suntimes.com",
      },
      {
        label: "WBEZ",
        kind: "Public radio",
        url: "https://www.wbez.org",
      },
      {
        label: "Block Club Chicago",
        kind: "Local news site",
        url: "https://blockclubchicago.org",
      },
    ],
    channels: [
      {
        owner: "Mayor of Chicago",
        platform: "Instagram",
        url: "https://www.instagram.com/chicagosmayor/",
      },
      {
        owner: "City of Chicago TV",
        platform: "YouTube",
        url: "https://www.youtube.com/user/cityofchicagotv",
      },
      {
        owner: "CTA",
        platform: "Instagram",
        url: "https://www.instagram.com/chicagocta/",
      },
      {
        owner: "CTA",
        platform: "Facebook",
        url: "https://www.facebook.com/thecta",
      },
      {
        owner: "CTA",
        platform: "YouTube",
        url: "https://www.youtube.com/user/CTAConnections",
      },
    ],
    safety: [
      {
        label: "CHI311",
        url: "https://311.chicago.gov",
        note: "Non-emergency city help.",
      },
      {
        label: "NotifyChicago",
        url: "https://www.chicago.gov/city/en/depts/oem/provdrs/alertchicago/svcs/notifychicago.html",
        note: "Free official alerts about storms and emergencies.",
      },
    ],
    firstWeek: [
      "Get a Ventra card or tap a contactless card on the L",
      "Sign up for NotifyChicago",
      "Buy a proper winter coat before November",
      "Walk the Lakefront Trail before it gets cold",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Cloud Gate Millennium Park",
      meet: "Chicago River DuSable Bridge",
      money: "Willis Tower Chicago",
      careers: "Chicago Board of Trade Building",
      rules: "Chicago greystone houses",
      news: "Tribune Tower Chicago",
      safety: "Chicago Water Tower",
    },
  },
};
