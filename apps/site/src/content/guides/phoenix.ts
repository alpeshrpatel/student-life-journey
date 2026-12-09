import type { CityGuide } from "./types.js";

export const phoenix: CityGuide = {
  id: "phoenix",
  checked: "2026-12-06",
  intro:
    "A spread-out desert metro. Most students live in Tempe or downtown and plan around the light rail and the heat.",
  transit: {
    modes: [
      {
        name: "Valley Metro Rail",
        kind: "Light rail",
        blurb:
          "Light rail links downtown Phoenix, Tempe (including ASU) and Mesa. Tempe also runs a streetcar loop.",
        url: "https://www.valleymetro.org",
      },
      {
        name: "Valley Metro Bus",
        photoQuery: "Valley Metro bus",
        kind: "Bus",
        blurb:
          "Buses cover the wider metro; the grid is big, so check frequency before you sign a lease.",
        url: "https://www.valleymetro.org",
      },
    ],
    passes: [
      {
        name: "Valley Metro fares and passes",
        who: "Everyone",
        blurb: "Valley Metro publishes current fares, passes and discounts.",
        url: "https://www.valleymetro.org",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Mill Avenue, Tempe",
        photoQuery: "Mill Avenue Tempe",
        budget: "mid",
        blurb: "The walkable strip beside ASU: coffee, burritos, late-night bites.",
      },
      {
        name: "Mesa and Chandler",
        photoQuery: "Downtown Mesa Arizona",
        budget: "cheap",
        blurb: "Big strip-mall food scenes with international menus and student prices.",
      },
      {
        name: "Roosevelt Row, downtown Phoenix",
        photoQuery: "Roosevelt Row mural",
        budget: "mid",
        blurb: "Murals, patios and local restaurants near ASU Downtown.",
      },
      {
        name: "Old Town Scottsdale",
        photoQuery: "Old Town Scottsdale",
        budget: "special",
        blurb: "Resort-style dining for a parent visit.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/arizona/phoenix_2875757/restaurants",
      covered: false,
      note: "Arizona has no Michelin Guide restaurant selection of its own at last check. This is the guide's Phoenix page, which shows whatever it lists.",
    },
  },
  community: {
    offices: [
      {
        label: "ASU: International Student and Scholar Center",
        url: "https://issc.asu.edu",
        photoQuery: "Old Main Arizona State University",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--az--Phoenix&source=GROUPS",
  },
  hoods: [
    {
      name: "Tempe",
      photoQuery: "Tempe Town Lake",
      campuses: "Arizona State University",
      tags: ["lively", "walkable"],
      blurb: "The student heart of the metro, with Mill Avenue and the light rail on its doorstep.",
      getting: "Walk, bike or take the rail.",
    },
    {
      name: "Downtown Phoenix",
      photoQuery: "Downtown Phoenix skyline",
      campuses: "ASU Downtown",
      tags: ["lively"],
      blurb: "Dense, with new apartments and the best transit connections.",
      getting: "Light rail runs through the middle.",
    },
    {
      name: "Mesa",
      photoQuery: "Mesa Arizona Temple",
      campuses: "Commute to ASU Tempe",
      tags: ["cheap", "quiet"],
      blurb: "Roomier and cheaper; you will want to be near a rail stop.",
      getting: "Light rail along the main road to Tempe.",
    },
    {
      name: "Chandler",
      photoQuery: "Arizona Avenue Chandler Arizona",
      campuses: "Commute to ASU Polytechnic and Tempe",
      tags: ["quiet"],
      blurb: "Suburban and calm. Plan for a bike or a car.",
      getting: "Buses and driving.",
    },
  ],
  essentials: [
    { label: "Arizona MVD (ID and licence)", url: "https://azmvdnow.gov" },
    { label: "City of Phoenix", url: "https://www.phoenix.gov" },
  ],
};
