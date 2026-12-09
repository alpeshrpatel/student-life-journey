import type { CityGuide } from "./types.js";

export const london: CityGuide = {
  id: "london",
  country: "uk",
  checked: "2026-12-09",
  intro:
    "A huge city that runs on the Tube, buses and trains. Fares depend on zones, so where you live and study sets your weekly travel bill.",
  transit: {
    modes: [
      {
        name: "London Underground (the Tube)",
        photoQuery: "London Underground roundel station sign",
        kind: "Metro",
        blurb:
          "Eleven lines, from Zone 1 in the centre out to Zone 6. Some lines run all night on Fridays and Saturdays.",
        lines: [
          { name: "Bakerloo", color: "#b36305" },
          { name: "Central", color: "#e32017" },
          { name: "Circle", color: "#ffd300" },
          { name: "District", color: "#00782a" },
          { name: "Hammersmith & City", color: "#f3a9bb" },
          { name: "Jubilee", color: "#a0a5a9" },
          { name: "Metropolitan", color: "#9b0056" },
          { name: "Northern", color: "#000000" },
          { name: "Piccadilly", color: "#003688" },
          { name: "Victoria", color: "#0098d4" },
          { name: "Waterloo & City", color: "#95cdba" },
        ],
        url: "https://tfl.gov.uk/modes/tube/",
      },
      {
        name: "Elizabeth line",
        photoQuery: "Elizabeth line Class 345 train",
        kind: "Commuter rail",
        blurb:
          "Fast, air-conditioned trains across central London, from Reading and Heathrow in the west to Abbey Wood and Shenfield in the east.",
        lines: [{ name: "Elizabeth line", color: "#6950a1" }],
        url: "https://tfl.gov.uk/modes/elizabeth-line/",
      },
      {
        name: "London buses",
        photoQuery: "London red double-decker bus",
        kind: "Bus",
        blurb:
          "Red buses go almost everywhere, many all night. One fare covers unlimited bus rides within an hour (the Hopper fare).",
        url: "https://tfl.gov.uk/modes/buses/",
      },
      {
        name: "London Overground and DLR",
        photoQuery: "Docklands Light Railway train",
        kind: "Light rail",
        blurb:
          "Overground lines ring the inner suburbs; the driverless DLR serves Canary Wharf, Stratford and Greenwich.",
        url: "https://tfl.gov.uk/modes/london-overground/",
      },
    ],
    passes: [
      {
        name: "Contactless and Oyster",
        who: "Everyone",
        blurb:
          "Tap a bank card, phone or Oyster card in and out. Daily and weekly caps stop you paying more than a Travelcard.",
        url: "https://tfl.gov.uk/fares",
      },
      {
        name: "18+ Student Oyster photocard",
        who: "Full-time students 18 and over",
        blurb:
          "Takes 30% off Travelcards and Bus & Tram Passes. Your university confirms you online.",
        url: "https://tfl.gov.uk/fares/free-and-discounted-travel/18-plus-student-oyster-photocard",
      },
      {
        name: "16-25 Railcard",
        who: "Ages 16 to 25, and full-time students",
        blurb:
          "A third off most rail fares, and off off-peak pay-as-you-go once added to an Oyster card.",
        url: "https://www.16-25railcard.co.uk",
      },
    ],
    apps: [
      { label: "Citymapper", url: "https://citymapper.com" },
      { label: "Transit (live arrivals)", url: "https://transitapp.com" },
    ],
  },
  food: {
    areas: [
      {
        name: "Brick Lane",
        photoQuery: "Brick Lane London street sign",
        budget: "cheap",
        blurb: "Bangladeshi curry houses, bagel bakeries and weekend food stalls in east London.",
      },
      {
        name: "Southall",
        photoQuery: "Southall Broadway London",
        budget: "cheap",
        blurb: "Punjabi restaurants, sweet shops and grocers, on the Elizabeth line.",
      },
      {
        name: "Chinatown",
        photoQuery: "Chinatown London Gerrard Street gate",
        budget: "mid",
        blurb: "Dim sum, noodle bars and bakeries in the West End, a walk from Bloomsbury.",
      },
      {
        name: "Borough Market",
        photoQuery: "Borough Market London",
        budget: "mid",
        blurb:
          "A covered food market by London Bridge: lunch from the stalls, groceries to take home.",
      },
      {
        name: "Edgware Road",
        photoQuery: "Edgware Road London shops",
        budget: "mid",
        blurb: "Lebanese grills, shisha cafes and late-night juice bars.",
      },
      {
        name: "Mayfair",
        photoQuery: "Mayfair London street",
        budget: "special",
        blurb: "Grand hotels and tasting menus, for the night your family visits.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/gb/en/greater-london/london/restaurants",
      bibUrl: "https://guide.michelin.com/gb/en/greater-london/london/restaurants/bib-gourmand",
      covered: true,
      note: "London has one of the largest Michelin Guide selections in the world.",
    },
  },
  community: {
    offices: [
      {
        label: "UCL: Student Immigration Advice",
        url: "https://www.ucl.ac.uk/study/immigration-and-visas/student-immigration-advice",
        photoQuery: "UCL Portico Wilkins Building",
      },
      {
        label: "King's College London: visa advice",
        url: "https://www.kcl.ac.uk/student-life/visa",
        photoQuery: "Bush House Aldwych King's College",
      },
      {
        label: "Imperial College London: international students",
        url: "https://www.imperial.ac.uk/students/international-students/",
        photoQuery: "Imperial College Main Entrance Exhibition Road",
      },
      {
        label: "Queen Mary: visas and international advice",
        url: "https://www.qmul.ac.uk/welfare/visas-international-advice/index.html",
        photoQuery: "Queen Mary University of London Queens Building",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=gb--17--London&source=GROUPS",
  },
  hoods: [
    {
      name: "Bloomsbury",
      photoQuery: "Bloomsbury Square London",
      campuses: "UCL, SOAS, Birkbeck, LSHTM",
      tags: ["walkable"],
      blurb: "Garden squares and university halls in Zone 1. Private flats here cost a lot.",
      getting: "Walk, or Russell Square, Euston Square and Goodge Street stations.",
    },
    {
      name: "King's Cross",
      photoQuery: "Granary Square King's Cross",
      campuses: "UCL, Central Saint Martins",
      tags: ["walkable", "lively"],
      blurb: "Rebuilt canal-side streets, tech offices and six Tube lines at one station.",
      getting: "King's Cross St Pancras: Victoria, Northern, Piccadilly and more.",
    },
    {
      name: "Camden Town",
      photoQuery: "Camden Lock Market",
      campuses: "UCL, Royal Veterinary College",
      tags: ["lively"],
      blurb: "Markets, gigs and late nights, with flats above the shops.",
      getting: "Northern line to Camden Town; buses down to Euston.",
    },
    {
      name: "Mile End and Stepney",
      photoQuery: "Mile End Park green bridge",
      campuses: "Queen Mary",
      tags: ["cheap", "lively"],
      blurb: "Shared houses and student blocks in the East End, near Brick Lane's food.",
      getting: "Central and District lines at Mile End and Stepney Green.",
    },
    {
      name: "Stratford",
      photoQuery: "Queen Elizabeth Olympic Park Stratford",
      campuses: "UCL East, University of East London, Loughborough London",
      tags: ["cheap", "walkable"],
      blurb: "New towers around the Olympic Park, with fast links into town.",
      getting: "Elizabeth, Central and Jubilee lines, DLR and Overground.",
    },
    {
      name: "Elephant and Castle",
      photoQuery: "Elephant and Castle railway station",
      campuses: "London South Bank University, London College of Communication, King's (Waterloo)",
      tags: ["cheap", "lively"],
      blurb: "South of the river and close to the centre, with Latin American cafes and new flats.",
      getting: "Northern and Bakerloo lines; many buses to the West End.",
    },
  ],
  essentials: [
    {
      label: "Find your local council (bins, council tax, parking)",
      url: "https://www.gov.uk/find-local-council",
    },
    { label: "Mayor of London and London Assembly", url: "https://www.london.gov.uk" },
  ],
  profile: {
    tagline:
      "A world capital of finance, law and the arts, where the Tube map shapes your week and the museums are free.",
    badges: ["Best for: finance, law, tech, arts", "Weather: mild and often grey", "No car needed"],
    population: {
      value: 8799800,
      area: "Greater London",
      source: "ONS Census 2021, via the Greater London Authority",
      url: "https://data.london.gov.uk/download/2n1y8/18e4a444-11a7-4777-b383-8cf199176157/2021%20census%20first%20release.pdf",
    },
    rent: {
      area: "London, all private tenancies, new and old",
      year: "October 2026",
      oneBed: 1774,
      twoBed: 2251,
      source: "ONS Price Index of Private Rents",
      url: "https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/priceindexofprivaterentsukmonthlypricestatistics",
    },
    climate: {
      station: "Heathrow",
      highs: [8, 9, 12, 15, 18, 22, 24, 23, 20, 16, 11, 9],
      lows: [3, 3, 4, 6, 9, 12, 14, 14, 12, 9, 5, 3],
      rain: 615,
      source: "Met Office 1991-2020 averages",
      url: "https://www.metoffice.gov.uk/research/climate/maps-and-data/location-specific-long-term-averages/gcpsveqyg",
    },
    salesTax: {
      rate: 20,
      source: "GOV.UK VAT rates",
      url: "https://www.gov.uk/vat-rates",
    },
    incomeTax: {
      summary:
        "The first £12,570 a year is usually tax-free, then 20%, with higher rates on bigger incomes. Your employer takes it from your pay.",
      source: "GOV.UK",
      url: "https://www.gov.uk/income-tax-rates",
    },
    minWage: {
      amount: 12.71,
      since: "2026-04-01",
      source: "GOV.UK (National Living Wage, 21 and over)",
      url: "https://www.gov.uk/national-minimum-wage-rates",
    },
    fit: {
      good: [
        "You want a global city with food from every corner of the world",
        "You work in finance, law, tech, media or the arts",
        "You would rather not own a car",
        "You like free museums, big parks and something on every night",
      ],
      think: [
        "Rent takes a big share of a student budget, so most people share",
        "Commutes from cheaper zones can take an hour each way",
        "Winter days are short and often grey",
        "Good rooms go within days: have your documents ready",
      ],
    },
    facts: [
      {
        label: "Time zone",
        value: "GMT in winter; British Summer Time (GMT+1) from late March to late October",
      },
      {
        label: "Airports",
        value: "Heathrow (LHR) on the Elizabeth line; Gatwick, Stansted, Luton, City",
      },
      { label: "Run by", value: "32 boroughs and the City of London, with a Mayor of London" },
      {
        label: "On the road",
        value: "Traffic drives on the left: look right first when you cross",
      },
    ],
    careers: {
      industries: [
        "Finance and fintech",
        "Law and consulting",
        "Tech and AI",
        "Media and the creative industries",
        "Health and life sciences",
      ],
      employers: [
        { label: "HSBC", url: "https://www.hsbc.com/careers" },
        { label: "Barclays", url: "https://search.jobs.barclays/" },
        { label: "Deloitte UK", url: "https://www.deloitte.com/uk/en/careers.html" },
        { label: "Google DeepMind", url: "https://deepmind.google/careers/" },
      ],
      boards: [
        { label: "NHS Jobs", url: "https://www.jobs.nhs.uk" },
        { label: "Civil Service Jobs", url: "https://www.civilservicejobs.service.gov.uk" },
      ],
    },
    rules: [
      {
        title: "Your deposit must be protected",
        body: "In England, a landlord must put your deposit in a government-approved scheme within 30 days and tell you which one.",
        url: "https://www.gov.uk/tenancy-deposit-protection",
      },
      {
        title: "Full-time students pay no council tax",
        body: "A home where everyone is a full-time student is exempt. Ask your university for a certificate and send it to your council.",
        url: "https://www.gov.uk/council-tax/discounts-for-full-time-students",
      },
      {
        title: "Bins and recycling depend on your borough",
        body: "Each council sets its own collection days and what goes in which bin.",
        url: "https://www.gov.uk/recycling-collections",
      },
      {
        title: "Urgent but not an emergency: call 111",
        body: "NHS 111 tells you where to go for medical help, day or night, and can book you in.",
        url: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-use-111/",
      },
    ],
    news: [
      { label: "BBC London", kind: "TV news", url: "https://www.bbc.co.uk/news/england/london" },
      { label: "The Standard", kind: "Newspaper", url: "https://www.standard.co.uk" },
      { label: "MyLondon", kind: "Local news site", url: "https://www.mylondon.news" },
    ],
    channels: [
      {
        owner: "Transport for London",
        platform: "Instagram",
        url: "https://www.instagram.com/transportforlondon/",
      },
      { owner: "Transport for London", platform: "TikTok", url: "https://www.tiktok.com/@tfl" },
      { owner: "Transport for London", platform: "X", url: "https://x.com/TfL" },
      {
        owner: "Transport for London",
        platform: "YouTube",
        url: "https://www.youtube.com/@TransportforLondon",
      },
      { owner: "Mayor of London", platform: "X", url: "https://twitter.com/mayoroflondon" },
      {
        owner: "Mayor of London",
        platform: "YouTube",
        url: "https://www.youtube.com/user/MayorsOfficeLondon",
      },
    ],
    safety: [
      {
        label: "Metropolitan Police",
        url: "https://www.met.police.uk",
        note: "Report a crime online, or call 101 when it is not an emergency.",
      },
      {
        label: "NHS 111",
        url: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-use-111/",
        note: "Medical help that cannot wait for your GP: call 111 or go online.",
      },
      {
        label: "UK emergency alerts",
        url: "https://www.gov.uk/alerts",
        note: "How the government's phone alerts work in a flood, fire or other danger.",
      },
    ],
    firstWeek: [
      "Tap a contactless card on the Tube, then order an 18+ Student Oyster photocard",
      "Register with a GP near where you live",
      "Apply for a National Insurance number if you will work",
      "Send your council a student certificate for council tax",
      "Check in with your university's international office",
    ],
    banners: {
      decide: "Tower Bridge London blue sky",
      meet: "Palace of Westminster from the South Bank",
      money: "City of London skyline from the Thames",
      careers: "Canary Wharf skyline",
      rules: "Terraced houses London street",
      news: "BBC Broadcasting House London",
      safety: "London Ambulance Service ambulance",
    },
  },
};
