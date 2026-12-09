import type { CityGuide } from "./types.js";

export const chicago: CityGuide = {
  id: "chicago",
  checked: "2026-12-06",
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
};
