import type { CityGuide } from "./types.js";

export const boston: CityGuide = {
  id: "boston",
  checked: "2026-12-06",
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
};
