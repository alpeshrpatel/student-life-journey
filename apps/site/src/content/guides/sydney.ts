import type { CityGuide } from "./types.js";

export const sydney: CityGuide = {
  id: "sydney",
  country: "au",
  checked: "2026-12-09",
  intro:
    "A harbour city spread over a huge area. Trains, the metro, light rail and ferries tie it together, and the suburb you pick decides your commute.",
  transit: {
    modes: [
      {
        name: "Sydney Trains",
        photoQuery: "Sydney Trains Waratah train Central station",
        kind: "Commuter rail",
        blurb:
          "Double-deck trains on numbered lines meet at Central and Town Hall. The T8 line stops at both airport terminals.",
        lines: [
          { name: "T1 North Shore & Western", color: "#f99d1c" },
          { name: "T2 Leppington & Inner West", color: "#0098cd" },
          { name: "T3 Liverpool & Inner West", color: "#f37021" },
          { name: "T4 Eastern Suburbs & Illawarra", color: "#005aa3" },
          { name: "T5 Cumberland", color: "#c4258f" },
          { name: "T8 Airport & South", color: "#00954c" },
          { name: "T9 Northern", color: "#d11f2f" },
        ],
        url: "https://transportnsw.info/routes/train",
      },
      {
        name: "Sydney Metro",
        photoQuery: "Sydney Metro train Chatswood",
        kind: "Metro",
        blurb:
          "Driverless trains every few minutes from the north-west, under the harbour and through the city. Stops include Macquarie University.",
        url: "https://www.sydneymetro.info",
      },
      {
        name: "Light rail",
        photoQuery: "Sydney light rail George Street",
        kind: "Light rail",
        blurb:
          "L2 and L3 run from Circular Quay down George Street to Randwick and Kingsford, past UNSW. L1 serves Pyrmont and the Inner West.",
        url: "https://transportnsw.info/routes/lightrail",
      },
      {
        name: "Ferries",
        photoQuery: "Sydney ferry Circular Quay",
        kind: "Ferry",
        blurb:
          "Ferries cross the harbour from Circular Quay to Manly, Parramatta and more. Same Opal fares.",
        url: "https://transportnsw.info/routes/ferry",
      },
    ],
    passes: [
      {
        name: "Opal card and contactless",
        who: "Everyone",
        blurb:
          "Tap on and off with an Opal card, a bank card or a phone. Daily and weekly caps limit what you pay.",
        url: "https://transportnsw.info/tickets-fares/opal",
      },
      {
        name: "Student concessions",
        who: "Domestic students",
        blurb:
          "Half-price Opal travel is for domestic students and a few sponsored scholars. Most international students pay adult fares.",
        url: "https://transportnsw.info/tickets-fares/eligibility-concessions/tertiary-tafe-students",
      },
      {
        name: "All fares",
        who: "Everyone",
        blurb: "Current fares and caps straight from Transport for NSW.",
        url: "https://transportnsw.info/tickets-fares/fares",
      },
    ],
    apps: [
      {
        label: "Opal Travel app",
        url: "https://transportnsw.info/plan/transport-apps/opal-travel-app",
      },
      { label: "Transit (live arrivals)", url: "https://transitapp.com" },
    ],
  },
  food: {
    areas: [
      {
        name: "Haymarket and Chinatown",
        photoQuery: "Dixon Street Chinatown Sydney",
        budget: "cheap",
        blurb: "Thai, Chinese and Malaysian food courts next to UTS and Central station.",
      },
      {
        name: "Harris Park",
        photoQuery: "Harris Park New South Wales shops",
        budget: "cheap",
        blurb: "Sydney's Little India: dosa, chaat and sweet shops near Parramatta.",
      },
      {
        name: "Cabramatta",
        photoQuery: "Cabramatta Freedom Plaza",
        budget: "cheap",
        blurb: "Pho, banh mi and Vietnamese markets in the south-west, on the T2 and T3 lines.",
      },
      {
        name: "Newtown",
        photoQuery: "King Street Newtown Sydney",
        budget: "mid",
        blurb: "Thai, vegan and pub food on King Street, next to the University of Sydney.",
      },
      {
        name: "Surry Hills",
        photoQuery: "Surry Hills Sydney Crown Street",
        budget: "mid",
        blurb: "Cafes and small bars a walk from Central.",
      },
      {
        name: "Circular Quay and The Rocks",
        photoQuery: "The Rocks Sydney",
        budget: "special",
        blurb: "Harbour views and tasting menus, for when family visits.",
      },
    ],
  },
  community: {
    offices: [
      {
        label: "University of Sydney: international students",
        url: "https://www.sydney.edu.au/study/international-students.html",
        photoQuery: "University of Sydney Quadrangle",
      },
      {
        label: "UNSW: international student support",
        url: "https://www.unsw.edu.au/student/support/services/international",
        photoQuery: "University of New South Wales library building",
      },
      {
        label: "UTS: international students",
        url: "https://www.uts.edu.au/for-students/international",
        photoQuery: "UTS Tower Sydney",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=au--Sydney&source=GROUPS",
  },
  hoods: [
    {
      name: "Kensington and Kingsford",
      photoQuery: "Kingsford Sydney Anzac Parade",
      campuses: "UNSW",
      tags: ["lively", "walkable"],
      blurb: "Shared flats and student blocks around UNSW, with cheap Asian food on Anzac Parade.",
      getting: "Walk, or the L2 and L3 light rail from the city.",
    },
    {
      name: "Newtown",
      photoQuery: "Newtown Sydney street art",
      campuses: "University of Sydney",
      tags: ["lively", "walkable"],
      blurb: "Terrace houses, street art and late nights beside the University of Sydney.",
      getting: "Walk to campus, or Newtown station on the T2 and T3 lines.",
    },
    {
      name: "Glebe",
      photoQuery: "Glebe Point Road Sydney",
      campuses: "University of Sydney, UTS",
      tags: ["walkable", "quiet"],
      blurb: "Leafy streets and old terraces between the two city campuses.",
      getting: "Walk, or buses along Glebe Point Road; L1 light rail nearby.",
    },
    {
      name: "Ultimo and Haymarket",
      photoQuery: "Dr Chau Chak Wing Building",
      campuses: "UTS, TAFE NSW Ultimo",
      tags: ["walkable", "lively"],
      blurb: "Student towers next to Chinatown and Central, small and pricey per square metre.",
      getting: "Walk to Central, Town Hall and the light rail.",
    },
    {
      name: "Parramatta",
      photoQuery: "Parramatta Square",
      campuses: "Western Sydney University",
      tags: ["cheap", "lively"],
      blurb: "Sydney's second centre, with newer flats and Harris Park's food next door.",
      getting: "T1 trains to the city in about 30 minutes; ferries and light rail too.",
    },
    {
      name: "Macquarie Park and Epping",
      photoQuery: "Macquarie University Sydney",
      campuses: "Macquarie University",
      tags: ["quiet"],
      blurb: "Office parks, family suburbs and quieter streets in the north-west.",
      getting: "Sydney Metro to Macquarie University station.",
    },
  ],
  essentials: [
    { label: "City of Sydney", url: "https://www.cityofsydney.nsw.gov.au" },
    { label: "Service NSW (photo card, licence)", url: "https://www.service.nsw.gov.au" },
  ],
  profile: {
    tagline:
      "Beaches, a famous harbour and big employers, in a city so spread out that your suburb shapes your week.",
    badges: [
      "Best for: finance, health, tech",
      "Winters: mild, no snow",
      "Beaches by bus and train",
    ],
    population: {
      value: 5231147,
      area: "Greater Sydney",
      source: "ABS 2021 Census",
      url: "https://abs.gov.au/census/find-census-data/quickstats/2021/1GSYD",
    },
    rent: {
      area: "City of Sydney, all dwellings, median rent on new bonds",
      year: "April to June 2026",
      studio: 555,
      oneBed: 800,
      twoBed: 1150,
      perWeek: true,
      source: "NSW Rent and Sales Report",
      url: "https://dcj.nsw.gov.au/about-us/families-and-communities-statistics/housing-rent-and-sales/rent-and-sales-report.html",
    },
    climate: {
      station: "Observatory Hill",
      highs: [27, 28, 26, 24, 22, 18, 18, 20, 22, 24, 25, 27],
      lows: [20, 20, 18, 15, 12, 10, 9, 10, 12, 15, 17, 18],
      snow: 0,
      rain: 1148,
      source: "WMO 1991-2020 normals from the Bureau of Meteorology",
      url: "https://www.ncei.noaa.gov/products/wmo-climate-normals",
    },
    salesTax: {
      rate: 10,
      source: "Australian Taxation Office (GST)",
      url: "https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/how-gst-works",
    },
    incomeTax: {
      summary:
        "Rates rise with income. If you are taxed as a resident, the first $18,200 a year is tax-free. Your employer takes tax from your pay.",
      source: "Australian Taxation Office",
      url: "https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents",
    },
    minWage: {
      amount: 26.44,
      since: "2026-07-01",
      source: "Fair Work Ombudsman (National Minimum Wage)",
      url: "https://www.fairwork.gov.au/newsroom/media-releases/2026-media-releases/july-2026/20260701-minimum-wage-increase-media-release",
    },
    fit: {
      good: [
        "You want beaches, parks and outdoor life all year",
        "You work in finance, health, tech or education",
        "You like mild winters with no snow",
        "You are happy on trains, the metro and ferries",
      ],
      think: [
        "Rents are quoted per week and are among Australia's highest",
        "Distances are big: a cheaper suburb can mean a long commute",
        "The summer sun is strong and sunburn comes fast",
        "Most student jobs are casual, with shifts that change each week",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "AEST (UTC+10); daylight saving (UTC+11) from October to April",
      },
      { label: "Airport", value: "Sydney Airport (SYD), on the T8 line" },
      { label: "State", value: "New South Wales" },
      {
        label: "On the road",
        value: "Traffic drives on the left: look right first when you cross",
      },
    ],
    careers: {
      industries: [
        "Banking and finance",
        "Health and education",
        "Tech",
        "Tourism and hospitality",
        "Construction and infrastructure",
      ],
      employers: [
        { label: "Commonwealth Bank", url: "https://www.commbank.com.au/about-us/careers.html" },
        { label: "Westpac", url: "https://www.westpac.com.au/about-westpac/careers/" },
        { label: "Atlassian", url: "https://www.atlassian.com/company/careers" },
        { label: "NSW Health", url: "https://www.health.nsw.gov.au/careers/Pages/default.aspx" },
      ],
      boards: [
        { label: "I work for NSW (state government jobs)", url: "https://iworkfor.nsw.gov.au" },
      ],
    },
    rules: [
      {
        title: "Your bond goes to the state, not the landlord",
        body: "In NSW, a rental bond is lodged with NSW Fair Trading. You get a receipt, and you claim it back through Rental Bonds Online.",
        url: "https://www.nsw.gov.au/housing-and-construction/renting-a-place-to-live/residential-rental-bonds",
      },
      {
        title: "Landlords cannot ask you to bid",
        body: "Agents in NSW may not invite offers above the advertised rent. You can still choose to offer more.",
        url: "https://www.nsw.gov.au/housing-and-construction/rules/advertising-and-rent-bidding-on-rental-properties",
      },
      {
        title: "Casual jobs pay a loading",
        body: "Casual workers get a higher hourly rate instead of paid leave. Check your rate against Fair Work's figures.",
        url: "https://www.fairwork.gov.au/tools-and-resources/fact-sheets/minimum-workplace-entitlements/minimum-wages",
      },
      {
        title: "Swim between the red and yellow flags",
        body: "Lifeguards watch the water between the flags. Rip currents catch strong swimmers too.",
        url: "https://beachsafe.org.au",
      },
      {
        title: "Most international students pay full Opal fares",
        body: "Concession Opal cards are for domestic students. Budget for adult fares unless your scholarship says otherwise.",
        url: "https://transportnsw.info/tickets-fares/eligibility-concessions/tertiary-tafe-students",
      },
    ],
    news: [
      { label: "The Sydney Morning Herald", kind: "Newspaper", url: "https://www.smh.com.au" },
      { label: "The Daily Telegraph", kind: "Newspaper", url: "https://www.dailytelegraph.com.au" },
      { label: "ABC Sydney", kind: "Public radio", url: "https://www.abc.net.au/sydney" },
    ],
    channels: [
      {
        owner: "City of Sydney",
        platform: "Instagram",
        url: "https://www.instagram.com/cityofsydney",
      },
      { owner: "City of Sydney", platform: "TikTok", url: "https://www.tiktok.com/@cityofsydney" },
      { owner: "City of Sydney", platform: "YouTube", url: "https://www.youtube.com/cityofsydney" },
      { owner: "City of Sydney", platform: "Facebook", url: "https://facebook.com/cityofsydney" },
      {
        owner: "Transport for NSW",
        platform: "Instagram",
        url: "https://www.instagram.com/transportfornsw/",
      },
      {
        owner: "Transport for NSW",
        platform: "YouTube",
        url: "https://www.youtube.com/user/TransportForNSW",
      },
    ],
    safety: [
      {
        label: "NSW emergency services",
        url: "https://www.nsw.gov.au/emergency/emergency-services",
        note: "Who to call for police (131 444 when it is not urgent), floods and storms.",
      },
      {
        label: "healthdirect",
        url: "https://www.healthdirect.gov.au",
        note: "Free health advice from a nurse, day or night: 1800 022 222.",
      },
      {
        label: "Beachsafe",
        url: "https://beachsafe.org.au",
        note: "Patrolled beaches, patrol times and today's conditions from Surf Life Saving.",
      },
    ],
    firstWeek: [
      "Get an Opal card, or tap your bank card on trains, buses and ferries",
      "Apply for your tax file number before your first shift",
      "Check your bond was lodged with NSW Fair Trading",
      "Learn the red and yellow flags before your first beach day",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Sydney Harbour Bridge from Kirribilli",
      meet: "Bondi Beach Sydney",
      money: "Sydney CBD skyline Barangaroo",
      careers: "University of Sydney Quadrangle",
      rules: "Paddington terrace houses Sydney",
      news: "Sydney Town Hall",
      safety: "Bondi lifeguard tower",
    },
  },
};
