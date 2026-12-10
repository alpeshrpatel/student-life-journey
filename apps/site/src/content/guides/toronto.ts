import type { CityGuide } from "./types.js";

export const toronto: CityGuide = {
  id: "toronto",
  country: "ca",
  checked: "2026-12-09",
  intro:
    "Canada's biggest city, where most students ride the TTC. Subway lines run under Yonge and Bloor, streetcars cross downtown and buses reach the rest.",
  transit: {
    modes: [
      {
        name: "TTC subway",
        photoQuery: "Toronto subway train TTC Line 1 platform",
        kind: "Metro",
        blurb:
          "Line 1 is a U under Yonge Street and University Avenue, past the University of Toronto, and reaches York University in the north. Line 2 runs east to west under Bloor and Danforth.",
        lines: [
          { name: "Line 1 Yonge-University", color: "#f8c300" },
          { name: "Line 2 Bloor-Danforth", color: "#00923f" },
          { name: "Line 4 Sheppard", color: "#a21a68" },
        ],
        url: "https://www.ttc.ca/routes-and-schedules",
      },
      {
        name: "TTC light rail",
        photoQuery: "Eglinton Crosstown light rail vehicle Toronto",
        kind: "Light rail",
        blurb:
          "Line 5 Eglinton crosses midtown east to west, underground through the centre. Line 6 Finch West serves the north-west, near Humber Polytechnic.",
        lines: [
          { name: "Line 5 Eglinton", color: "#f47b20" },
          { name: "Line 6 Finch West", color: "#969594" },
        ],
        url: "https://www.ttc.ca/routes-and-schedules",
      },
      {
        name: "TTC streetcars",
        photoQuery: "Toronto Flexity streetcar King Street",
        kind: "Streetcar",
        blurb:
          "Red streetcars run along King, Queen, Dundas, College and Spadina. Board at any door when you tap a card.",
        url: "https://www.ttc.ca/routes-and-schedules",
      },
      {
        name: "GO Transit and UP Express",
        photoQuery: "GO Transit train Union Station Toronto",
        kind: "Commuter rail",
        blurb:
          "GO trains and buses reach the suburbs from Union Station. UP Express links Union to Pearson Airport.",
        url: "https://www.gotransit.com",
      },
    ],
    passes: [
      {
        name: "PRESTO card",
        who: "Everyone",
        blurb:
          "The fare card for the TTC, GO and UP Express. You can also tap a bank card or phone at the reader.",
        url: "https://www.prestocard.ca",
      },
      {
        name: "Post-secondary student fares",
        who: "Full-time students",
        blurb:
          "The TTC lists who qualifies for student fares, the ID you need and how to load them on PRESTO.",
        url: "https://www.ttc.ca/Fares-and-passes/Fares-types-and-discounts",
      },
      {
        name: "All fares",
        who: "Everyone",
        blurb: "Current fares and passes straight from the TTC.",
        url: "https://www.ttc.ca/Fares-and-passes",
      },
    ],
    apps: [
      { label: "Transit (live arrivals)", url: "https://transitapp.com" },
      { label: "UP Express to the airport", url: "https://www.upexpress.com" },
    ],
  },
  food: {
    areas: [
      {
        name: "Chinatown on Spadina",
        photoQuery: "Spadina Avenue Chinatown Toronto",
        budget: "cheap",
        blurb: "Dumplings, noodles and bakeries a short walk from the University of Toronto.",
      },
      {
        name: "Kensington Market",
        photoQuery: "Kensington Market Toronto Augusta Avenue",
        budget: "cheap",
        blurb: "Tacos, empanadas, vintage shops and fruit stands in a few small streets.",
      },
      {
        name: "Gerrard India Bazaar",
        photoQuery: "Gerrard India Bazaar Toronto",
        budget: "cheap",
        blurb: "South Asian restaurants and sweet shops on Gerrard Street East.",
      },
      {
        name: "Koreatown on Bloor",
        photoQuery: "Koreatown Toronto Bloor Street West",
        budget: "mid",
        blurb:
          "Korean barbecue, fried chicken and late-night snacks on the Line 2 strip near Christie.",
      },
      {
        name: "Little Italy on College",
        photoQuery: "Little Italy College Street Toronto",
        budget: "mid",
        blurb: "Patios, pizza and cafes along College Street, on the 506 streetcar.",
      },
      {
        name: "Yorkville",
        photoQuery: "Yorkville Toronto Bloor Street",
        budget: "special",
        blurb: "Where people book a birthday dinner or a tasting menu.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/ca/en/ontario/toronto/restaurants",
      covered: true,
      note: "Toronto has had its own Michelin Guide selection since 2022.",
    },
  },
  community: {
    offices: [
      {
        label: "University of Toronto: Centre for International Experience",
        url: "https://internationalexperience.utoronto.ca/",
        photoQuery: "University College University of Toronto",
      },
      {
        label: "Toronto Metropolitan University: International Student Support",
        url: "https://www.torontomu.ca/international/",
        photoQuery: "Ryerson University Student Learning Centre Yonge Street",
      },
      {
        label: "Seneca Polytechnic: International",
        url: "https://www.senecapolytechnic.ca/international.html",
        photoQuery: "cat:Seneca Polytechnic",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=ca--on--Toronto&source=GROUPS",
  },
  hoods: [
    {
      name: "The Annex",
      photoQuery: "The Annex Toronto houses",
      campuses: "University of Toronto (St. George)",
      tags: ["walkable", "lively"],
      blurb: "Victorian houses split into flats, next to campus and the Bloor strip.",
      getting: "Walk, or Line 1 and Line 2 at Spadina and St George.",
    },
    {
      name: "Chinatown and Kensington",
      photoQuery: "Kensington Market Toronto",
      campuses: "University of Toronto, OCAD University",
      tags: ["cheap", "lively"],
      blurb: "Older rooms above shops, cheap food downstairs and campus a walk away.",
      getting: "510 Spadina and 505 Dundas streetcars.",
    },
    {
      name: "Church-Wellesley and Garden District",
      photoQuery: "Church Street Toronto Church and Wellesley",
      campuses: "Toronto Metropolitan University",
      tags: ["walkable", "lively"],
      blurb: "High-rise flats close to TMU and Yonge Street, with the Village's bars nearby.",
      getting: "Line 1 to College or Wellesley.",
    },
    {
      name: "The Danforth",
      photoQuery: "Danforth Avenue Greektown Toronto",
      campuses: "Commute to downtown campuses",
      tags: ["quiet", "walkable"],
      blurb: "Greektown's restaurants along the avenue, with quieter streets of houses behind it.",
      getting: "Line 2 to Broadview, Chester or Pape.",
    },
    {
      name: "North York Centre",
      photoQuery: "North York City Centre Mel Lastman Square",
      campuses: "York University, Seneca (Newnham)",
      tags: ["cheap", "quiet"],
      blurb:
        "Condo towers on the subway, often cheaper than downtown, with a big Korean and Persian food scene.",
      getting: "Line 1 to North York Centre or Finch, then a bus to campus.",
    },
    {
      name: "Scarborough",
      photoQuery: "University of Toronto Scarborough campus",
      campuses: "University of Toronto Scarborough, Centennial College",
      tags: ["cheap", "quiet"],
      blurb: "Basement apartments and shared houses near the east-end campuses.",
      getting: "Buses from Kennedy station on Line 2.",
    },
  ],
  essentials: [
    { label: "City of Toronto", url: "https://www.toronto.ca" },
    {
      label: "ServiceOntario (photo card, licence)",
      url: "https://www.ontario.ca/page/serviceontario",
    },
  ],
  profile: {
    tagline:
      "Canada's biggest city: banks, tech and film, and close to half its people born in another country.",
    badges: [
      "Best for: finance, tech, health",
      "Winters: cold and snowy",
      "Subways and streetcars",
    ],
    population: {
      value: 2794356,
      source: "Statistics Canada 2021 Census, via the City of Toronto",
      url: "https://www.toronto.ca/wp-content/uploads/2022/02/92e3-City-Planning-2021-Census-Backgrounder-Population-Dwellings-Backgrounder.pdf",
    },
    rent: {
      area: "Former City of Toronto, purpose-built rentals that were vacant in October",
      year: "October 2026",
      studio: 1616,
      oneBed: 2151,
      twoBed: 2836,
      source: "CMHC Rental Market Survey",
      url: "https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/market-reports/rental-market-reports-major-centres",
    },
    climate: {
      station: "Toronto Pearson Airport",
      highs: [-1, 0, 5, 12, 19, 25, 27, 26, 22, 15, 8, 2],
      lows: [-9, -8, -4, 2, 8, 14, 17, 16, 12, 5, 0, -5],
      snow: 115,
      rain: 807,
      source: "Environment Canada 1991-2020 normals",
      url: "https://climate.weather.gc.ca/climate_normals/index_e.html",
    },
    salesTax: {
      rate: 13,
      source: "Canada Revenue Agency (HST in Ontario)",
      url: "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate.html",
    },
    incomeTax: {
      summary:
        "Federal and Ontario tax, both rising with income. Employers take it from each pay cheque; file a return each spring.",
      source: "Canada Revenue Agency",
      url: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/canadian-income-tax-rates-individuals-current-previous-years/current-year.html",
    },
    minWage: {
      amount: 17.95,
      since: "2026-10-01",
      source: "Government of Ontario",
      url: "https://www.ontario.ca/document/your-guide-employment-standards-act-0/minimum-wage",
    },
    fit: {
      good: [
        "You want one of the most diverse cities in the world",
        "You work in finance, tech, health or film",
        "You would rather ride a subway or streetcar than drive",
        "You like neighbourhoods with their own food and festivals",
      ],
      think: [
        "Rents are among the highest in Canada, so most students share",
        "Winter runs from December to March, with snow and ice",
        "Cheaper areas can mean a long bus and subway ride",
        "Basement flats are common: check windows, exits and the lease",
      ],
    },
    facts: [
      { label: "Time zone", value: "Eastern Time (ET)" },
      { label: "Airports", value: "Pearson (YYZ) on UP Express; Billy Bishop (YTZ) by the lake" },
      { label: "Province", value: "Ontario" },
      { label: "Next door", value: "Mississauga, Brampton, Vaughan and Markham" },
    ],
    careers: {
      industries: [
        "Banking and finance",
        "Tech and AI",
        "Health and life sciences",
        "Film and TV",
        "Higher education",
      ],
      employers: [
        { label: "RBC", url: "https://jobs.rbc.com/ca/en" },
        { label: "TD", url: "https://careers.td.com/" },
        { label: "Rogers", url: "https://jobs.rogers.com/" },
        { label: "Google Toronto", url: "https://www.google.com/about/careers/applications/" },
        { label: "University of Toronto", url: "https://jobs.utoronto.ca/" },
      ],
      boards: [{ label: "City of Toronto jobs", url: "https://jobs.toronto.ca/jobsatcity/" }],
    },
    rules: [
      {
        title: "Tax is added at the till",
        body: "Shelf prices in Ontario leave out the 13% HST. It is added when you pay, so budget a little over the sticker.",
        url: "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate.html",
      },
      {
        title: "Know your rights as a renter",
        body: "Most Ontario leases use the government's standard lease, and rent increases in many older buildings are capped each year. Read the rules before you sign.",
        url: "https://www.ontario.ca/page/renting-ontario-your-rights",
      },
      {
        title: "The Landlord and Tenant Board settles disputes",
        body: "Problems over repairs, deposits or evictions go to this tribunal, not to court.",
        url: "https://tribunalsontario.ca/ltb/",
      },
      {
        title: "Cannabis is legal at 19, with limits",
        body: "Buy only from licensed stores, and never use it in a car or most public places near children.",
        url: "https://www.ontario.ca/page/cannabis-laws",
      },
      {
        title: "Sort your waste",
        body: "Toronto sorts into the Blue Bin, the Green Bin for food and garbage. Your building or street has its own collection day.",
        url: "https://www.toronto.ca/services-payments/recycling-organics-garbage/",
      },
    ],
    news: [
      { label: "Toronto Star", kind: "Newspaper", url: "https://www.thestar.com" },
      { label: "The Globe and Mail", kind: "Newspaper", url: "https://www.theglobeandmail.com" },
      { label: "CBC Toronto", kind: "TV news", url: "https://www.cbc.ca/news/canada/toronto" },
      { label: "CP24", kind: "TV news", url: "https://www.cp24.com" },
    ],
    channels: [
      {
        owner: "City of Toronto",
        platform: "YouTube",
        url: "https://www.youtube.com/thecityoftoronto",
      },
      { owner: "City of Toronto", platform: "Facebook", url: "https://www.facebook.com/cityofto/" },
      { owner: "TTC", platform: "Instagram", url: "https://www.instagram.com/takethettc" },
      { owner: "TTC", platform: "X", url: "https://twitter.com/TTCnotices" },
      { owner: "TTC", platform: "YouTube", url: "https://www.youtube.com/officialttcchannel" },
    ],
    safety: [
      {
        label: "311 Toronto",
        url: "https://www.toronto.ca/home/311-toronto-at-your-service/",
        note: "Non-emergency city help: garbage, potholes, noise and heat in your building.",
      },
      {
        label: "Alert Ready",
        url: "https://www.alertready.ca",
        note: "Canada's emergency alerts reach phones on their own; this page explains them.",
      },
      {
        label: "Health811",
        url: "https://health811.ontario.ca",
        note: "Free health advice from a nurse, day or night: call 811.",
      },
    ],
    firstWeek: [
      "Get a PRESTO card, or tap your bank card on the TTC",
      "Apply for your Social Insurance Number before you look for work",
      "Open a bank account with your passport and study permit",
      "Learn your building's Blue Bin and Green Bin days",
      "Check in with your school's international office",
    ],
    banners: {
      decide: "Toronto skyline CN Tower from Toronto Islands",
      meet: "Nathan Phillips Square Toronto sign",
      money: "First Canadian Place Toronto-Dominion Centre towers",
      careers: "University College University of Toronto",
      rules: "Toronto Old City Hall",
      news: "CBC Broadcasting Centre Toronto",
      safety: "Toronto General Hospital",
    },
  },
};
