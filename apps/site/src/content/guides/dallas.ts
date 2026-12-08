import type { CityGuide } from "./types.js";

export const dallas: CityGuide = {
  id: "dallas",
  checked: "2026-12-06",
  intro:
    "A sprawling metro built around cars. Rail helps in the middle, so check how you will get to campus and the grocery store before choosing where to live.",
  transit: {
    modes: [
      {
        name: "DART Rail",
        photoQuery: "DART light rail train",
        kind: "Light rail",
        blurb:
          "Colour-named lines link downtown Dallas, Deep Ellum, Plano, Richardson and the airport.",
        lines: [
          { name: "Red", color: "#c8102e" },
          { name: "Blue", color: "#0072ce" },
          { name: "Green", color: "#00843d" },
          { name: "Orange", color: "#ff6900" },
        ],
        url: "https://www.dart.org",
      },
      {
        name: "DART buses and streetcar",
        photoQuery: "Dallas Streetcar Union Station",
        kind: "Bus",
        blurb:
          "Buses reach neighbourhoods off the rail; a short streetcar runs through downtown and Oak Cliff.",
        url: "https://www.dart.org",
      },
      {
        name: "Trinity Railway Express",
        photoQuery: "Trinity Railway Express train",
        kind: "Commuter rail",
        blurb: "Train between Dallas and Fort Worth.",
        url: "https://www.dart.org",
      },
    ],
    passes: [
      {
        name: "GoPass app",
        who: "Everyone",
        blurb: "Buy and show DART tickets from your phone. See DART's site for fares and passes.",
        url: "https://www.dart.org",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Richardson and Plano",
        photoQuery: "Downtown Plano Texas",
        budget: "cheap",
        blurb: "Huge Indian, Korean and Chinese food scenes in the north, near UT Dallas.",
      },
      {
        name: "Deep Ellum",
        photoQuery: "Deep Ellum mural",
        budget: "mid",
        blurb: "Live music, tacos and late-night bites, on the rail.",
      },
      {
        name: "Bishop Arts, Oak Cliff",
        photoQuery: "Bishop Arts District",
        budget: "mid",
        blurb: "A walkable district of small restaurants and cafes.",
      },
      {
        name: "Uptown and Highland Park",
        photoQuery: "Highland Park Village",
        budget: "special",
        blurb: "Polished dining for special nights.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/texas/dallas_2954570/restaurants",
      bibUrl: "https://guide.michelin.com/us/en/texas/dallas_2954570/restaurants/bib-gourmand",
      starredUrl: "https://guide.michelin.com/us/en/texas/restaurants/1-star-michelin",
      covered: true,
      note: "Texas has its own Michelin Guide selection. The starred link covers the whole state.",
    },
  },
  community: {
    offices: [
      {
        label: "UT Dallas: International Student Services",
        url: "https://isso.utdallas.edu",
        photoQuery: "University of Texas at Dallas",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--tx--Dallas&source=GROUPS",
  },
  hoods: [
    {
      name: "Richardson",
      photoQuery: "University of Texas at Dallas",
      campuses: "UT Dallas",
      tags: ["cheap", "quiet"],
      blurb: "Student apartments and big grocery stores around the campus.",
      getting: "Red and Orange Lines, buses and bikes.",
    },
    {
      name: "Plano",
      photoQuery: "Plano Texas Legacy",
      campuses: "Commute to UT Dallas",
      tags: ["quiet"],
      blurb: "Suburban and well served by supermarkets; plan for a car.",
      getting: "Red and Orange Lines; buses.",
    },
    {
      name: "University Park",
      photoQuery: "Dallas Hall Southern Methodist University",
      campuses: "SMU",
      tags: ["quiet", "walkable"],
      blurb: "A leafy neighbourhood around campus with a pricey rent.",
      getting: "Walk, bike or the Red and Blue Lines nearby.",
    },
    {
      name: "Uptown and Deep Ellum",
      photoQuery: "Klyde Warren Park Dallas",
      campuses: "Commute downtown",
      tags: ["lively", "walkable"],
      blurb: "The most walkable parts of the city, with rail close.",
      getting: "Green, Blue and Red Lines.",
    },
  ],
  essentials: [
    { label: "Texas DPS (ID and licence)", url: "https://www.dps.texas.gov" },
    { label: "City of Dallas", url: "https://dallascityhall.com" },
  ],
};
