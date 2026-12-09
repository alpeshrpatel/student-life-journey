import type { CityGuide } from "./types.js";

export const newYork: CityGuide = {
  id: "new-york",
  checked: "2026-12-06",
  intro:
    "The subway runs all day and night, so most students pick a borough by commute and rent. Trains matter more than distance.",
  transit: {
    modes: [
      {
        name: "NYC Subway",
        photoQuery: "New York City Subway R160 train",
        kind: "Metro",
        blurb:
          "Numbered and lettered lines cover Manhattan, Brooklyn, Queens and the Bronx. Express and local trains share some tracks, so read the signs before boarding.",
        lines: [
          { name: "1 2 3", color: "#ee352e" },
          { name: "4 5 6", color: "#00933c" },
          { name: "7", color: "#b933ad" },
          { name: "A C E", color: "#0039a6" },
          { name: "B D F M", color: "#ff6319" },
          { name: "G", color: "#6cbe45" },
          { name: "J Z", color: "#996633" },
          { name: "L", color: "#a7a9ac" },
          { name: "N Q R W", color: "#fccc0a" },
        ],
        url: "https://www.mta.info",
      },
      {
        name: "MTA buses",
        photoQuery: "MTA New York City bus",
        kind: "Bus",
        blurb:
          "Buses fill the gaps the subway leaves, especially across town and in outer boroughs.",
        url: "https://www.mta.info",
      },
      {
        name: "PATH to New Jersey",
        photoQuery: "PATH train Jersey City",
        kind: "Metro",
        blurb:
          "The train to Jersey City and Hoboken, a cheaper-rent option for Manhattan commuters.",
        url: "https://www.panynj.gov/path/en/index.html",
      },
    ],
    passes: [
      {
        name: "OMNY tap-to-pay",
        who: "Everyone",
        blurb: "Tap a contactless card or phone at the turnstile. OMNY explains its fare capping.",
        url: "https://omny.info",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Jackson Heights and Flushing, Queens",
        photoQuery: "Jackson Heights 74th Street",
        budget: "cheap",
        blurb: "Some of the best cheap regional food in the country, a subway ride from campus.",
      },
      {
        name: "Chinatown and the East Village",
        photoQuery: "Chinatown Manhattan Mott Street",
        budget: "cheap",
        blurb: "Dumplings, noodles and ramen at student prices.",
      },
      {
        name: "Brooklyn: Williamsburg and Bushwick",
        photoQuery: "Domino Sugar Refinery Williamsburg",
        budget: "mid",
        blurb: "Cafes, pizza and neighbourhood restaurants.",
      },
      {
        name: "West Village and SoHo",
        photoQuery: "SoHo cast iron architecture",
        budget: "special",
        blurb: "Celebration dinners and tasting menus.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/new-york-state/new-york/restaurants",
      starredUrl:
        "https://guide.michelin.com/us/en/new-york-state/new-york/restaurants/all-starred",
      bibUrl: "https://guide.michelin.com/us/en/new-york-state/new-york/restaurants/bib-gourmand",
      covered: true,
      note: "The Bib Gourmand list is the Michelin Guide's good-value picks.",
    },
  },
  community: {
    offices: [
      {
        label: "Columbia: ISSO",
        url: "https://isso.columbia.edu",
        photoQuery: "Low Memorial Library Columbia University",
      },
      {
        label: "NYU: Office of Global Services",
        url: "https://www.nyu.edu/students/student-information-and-resources/student-community-life/office-of-global-services.html",
        photoQuery: "Washington Square Park",
      },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--ny--New%20York&source=GROUPS",
  },
  hoods: [
    {
      name: "Morningside Heights and Harlem",
      photoQuery: "Morningside Park Manhattan",
      campuses: "Columbia, City College",
      tags: ["walkable", "lively"],
      blurb: "A campus neighbourhood on the 1 line with cheaper rent as you go north.",
      getting: "1 train, or walk.",
    },
    {
      name: "Greenwich Village and East Village",
      photoQuery: "Washington Square Arch",
      campuses: "NYU, The New School",
      tags: ["lively", "walkable"],
      blurb: "The most central and the priciest option; everything is a walk away.",
      getting: "Many lines meet at Union Square and West 4th.",
    },
    {
      name: "Astoria and Long Island City, Queens",
      photoQuery: "Astoria Park Queens",
      campuses: "Commute to Manhattan campuses",
      tags: ["cheap", "lively"],
      blurb: "Good food and lower rent than Manhattan, with a short ride into town.",
      getting: "N, W, R, 7 and E, M trains.",
    },
    {
      name: "Brooklyn",
      photoQuery: "Brooklyn Bridge Park",
      campuses: "Pratt, NYU Tandon, commuters",
      tags: ["cheap", "lively"],
      blurb: "Many neighbourhoods; pick by the line, not the name.",
      getting: "L, G, A, C, F and R trains.",
    },
    {
      name: "Jersey City",
      photoQuery: "Jersey City Exchange Place skyline",
      campuses: "Commute to Manhattan",
      tags: ["cheap", "quiet"],
      blurb: "Across the river and often cheaper; check the PATH route to your campus.",
      getting: "PATH trains.",
    },
  ],
  essentials: [
    { label: "New York State DMV (ID and licence)", url: "https://dmv.ny.gov" },
    { label: "City of New York", url: "https://www.nyc.gov" },
  ],
};
