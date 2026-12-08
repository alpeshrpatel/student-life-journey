import type { CityGuide } from "./types.js";

export const losAngeles: CityGuide = {
  id: "los-angeles",
  checked: "2026-12-06",
  intro:
    "A very big city. A rail line helps, but most students pick a neighbourhood near campus and take buses or bikes for the rest.",
  transit: {
    modes: [
      {
        name: "Metro Rail",
        photoQuery: "Los Angeles Metro Rail train",
        kind: "Metro",
        blurb:
          "Six lettered lines (A, B, C, D, E, K) link downtown, Hollywood, Santa Monica, Pasadena, Long Beach and more. The D Line reaches Koreatown and Wilshire.",
        lines: [
          { name: "A" },
          { name: "B" },
          { name: "C" },
          { name: "D" },
          { name: "E" },
          { name: "K" },
        ],
        url: "https://www.metro.net",
      },
      {
        name: "Metro and LADOT buses",
        photoQuery: "Los Angeles Metro bus",
        kind: "Bus",
        blurb: "Buses are the backbone; DASH shuttles cover short hops downtown and near campuses.",
        url: "https://www.metro.net",
      },
      {
        name: "Metrolink",
        photoQuery: "Metrolink train Union Station",
        kind: "Commuter rail",
        blurb: "Commuter rail for longer trips from Union Station.",
        url: "https://www.metrolinktrains.com",
      },
    ],
    passes: [
      {
        name: "TAP card",
        who: "Everyone",
        blurb: "The reloadable card for LA Metro and most local buses.",
        url: "https://www.taptogo.net",
      },
      {
        name: "Metro fares",
        who: "Everyone",
        blurb: "Current fares, passes and discounts straight from Metro.",
        url: "https://www.metro.net/riding/fares/",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Koreatown",
        photoQuery: "Koreatown Wilshire",
        budget: "cheap",
        blurb: "Late-night Korean barbecue and soups, plus cheaper lunch menus.",
      },
      {
        name: "San Gabriel Valley",
        photoQuery: "Alhambra California downtown",
        budget: "cheap",
        blurb: "Dumplings and regional Chinese food, famous across the country.",
      },
      {
        name: "Westwood and Santa Monica",
        photoQuery: "Santa Monica Pier",
        budget: "mid",
        blurb: "Student cafes and casual restaurants around UCLA.",
      },
      {
        name: "Downtown and Arts District",
        photoQuery: "Downtown Los Angeles skyline",
        budget: "mid",
        blurb: "A fast-growing food scene near USC and the rail lines.",
      },
      {
        name: "Beverly Hills and West Hollywood",
        photoQuery: "Rodeo Drive Beverly Hills",
        budget: "special",
        blurb: "For a very good night out.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/california/us-los-angeles/restaurants",
      starredUrl:
        "https://guide.michelin.com/en/us/california/us-los-angeles/restaurants/all-starred",
      bibUrl: "https://guide.michelin.com/us/en/california/us-los-angeles/restaurants/bib-gourmand",
      covered: true,
      note: "Michelin covers the whole California guide; the starred page lists every starred restaurant.",
    },
  },
  community: {
    offices: [
      {
        label: "UCLA: Dashew Center for International Students",
        url: "https://internationalcenter.ucla.edu",
        photoQuery: "Royce Hall Powell Library UCLA",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--ca--Los%20Angeles&source=GROUPS",
  },
  hoods: [
    {
      name: "Westwood",
      photoQuery: "Westwood Village",
      campuses: "UCLA",
      tags: ["walkable", "lively"],
      blurb: "Walkable to campus but busy, with some of the highest student rents in the city.",
      getting: "Walk, or buses on Wilshire and Sunset.",
    },
    {
      name: "University Park and Exposition Park",
      photoQuery: "Bovard Administration Building University of Southern California",
      campuses: "USC",
      tags: ["lively", "cheap"],
      blurb: "The USC district, with food on Figueroa and rail on the doorstep.",
      getting: "E Line to Expo Park/USC.",
    },
    {
      name: "Koreatown",
      photoQuery: "Koreatown Vermont Avenue Los Angeles",
      campuses: "Commute to both",
      tags: ["cheap", "lively"],
      blurb: "Dense, cheaper for the location and awake at all hours.",
      getting: "D Line.",
    },
    {
      name: "Santa Monica",
      photoQuery: "Santa Monica beach",
      campuses: "Santa Monica College, commute to UCLA",
      tags: ["quiet", "lively"],
      blurb: "Beach-side and calm; more expensive.",
      getting: "E Line and Big Blue Bus.",
    },
    {
      name: "Pasadena",
      photoQuery: "Pasadena City Hall",
      campuses: "Caltech, Pasadena City College",
      tags: ["quiet"],
      blurb: "Leafy and calmer, with the A Line into downtown.",
      getting: "A Line.",
    },
  ],
  essentials: [
    { label: "California DMV (ID and licence)", url: "https://www.dmv.ca.gov" },
    { label: "City of Los Angeles", url: "https://www.lacity.gov" },
  ],
};
