import type { CityGuide } from "./types.js";

export const seattle: CityGuide = {
  id: "seattle",
  checked: "2026-12-06",
  intro:
    "Hills, water and rain. Link light rail runs north to the University of Washington, and an ORCA card works on nearly everything.",
  transit: {
    modes: [
      {
        name: "Link light rail",
        photoQuery: "Sound Transit Link train",
        kind: "Light rail",
        blurb:
          "The 1 Line runs from Lynnwood through downtown and the University of Washington to the airport; the 2 Line serves the Eastside.",
        lines: [{ name: "1 Line" }, { name: "2 Line" }],
        url: "https://www.soundtransit.org",
      },
      {
        name: "King County Metro buses",
        photoQuery: "King County Metro bus",
        kind: "Bus",
        blurb: "The bus network that reaches almost everywhere else.",
        url: "https://kingcounty.gov/en/dept/metro",
      },
      {
        name: "Sounder and ferries",
        photoQuery: "Washington State Ferries",
        kind: "Commuter rail",
        blurb: "Commuter trains south to Tacoma and north to Everett; ferries cross Puget Sound.",
        url: "https://www.soundtransit.org",
      },
    ],
    passes: [
      {
        name: "ORCA card",
        who: "Everyone",
        blurb: "One card for Link, Metro, Sounder, ferries and more.",
        url: "https://www.myorca.com",
      },
      {
        name: "UW U-PASS",
        who: "University of Washington students",
        blurb: "UW explains how its student transit pass works.",
        url: "https://transportation.uw.edu/u-pass",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "University District: the Ave",
        photoQuery: "University Way the Ave",
        budget: "cheap",
        blurb: "Student-priced noodles, teriyaki and bubble tea around UW.",
      },
      {
        name: "Chinatown-International District",
        photoQuery: "Hing Hay Park International District",
        budget: "cheap",
        blurb: "Pho, dim sum and bakeries on the light rail.",
      },
      {
        name: "Capitol Hill and Fremont",
        photoQuery: "Capitol Hill Pike Pine",
        budget: "mid",
        blurb: "Cafes and neighbourhood restaurants with plenty of vegetarian options.",
      },
      {
        name: "Ballard and Pike Place",
        photoQuery: "Pike Place Market",
        budget: "special",
        blurb: "Seafood and market-led dining for a treat.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/selection/united-states/restaurants",
      covered: false,
      note: "Seattle has no Michelin Guide restaurant selection at last check. This is the guide's US hub, where a selection would appear.",
    },
  },
  community: {
    offices: [
      {
        label: "University of Washington: International Student Services",
        url: "https://iss.washington.edu",
        photoQuery: "Drumheller Fountain University of Washington",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--wa--Seattle&source=GROUPS",
  },
  hoods: [
    {
      name: "University District",
      photoQuery: "Suzzallo Library University of Washington",
      campuses: "University of Washington",
      tags: ["cheap", "walkable"],
      blurb:
        "The student neighbourhood, with the Ave on your doorstep and light rail at the campus edge.",
      getting: "1 Line to U District or Husky Stadium.",
    },
    {
      name: "Capitol Hill",
      photoQuery: "Cal Anderson Park",
      campuses: "Seattle University, commute to UW",
      tags: ["lively", "walkable"],
      blurb: "Nightlife, cafes and tall apartment buildings, one rail ride to UW.",
      getting: "1 Line to Capitol Hill.",
    },
    {
      name: "Fremont and Ballard",
      photoQuery: "Fremont Troll",
      campuses: "Commute to UW",
      tags: ["lively", "quiet"],
      blurb: "Small-town feel inside the city, linked by buses.",
      getting: "King County Metro buses.",
    },
    {
      name: "Bellevue",
      photoQuery: "Bellevue skyline",
      campuses: "Commute to tech campuses",
      tags: ["quiet"],
      blurb: "Across the lake, with new apartments and the 2 Line.",
      getting: "2 Line and buses.",
    },
  ],
  essentials: [
    { label: "Washington DOL (ID and licence)", url: "https://dol.wa.gov" },
    { label: "City of Seattle", url: "https://www.seattle.gov" },
  ],
};
