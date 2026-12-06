import type { CityGuide } from "./types.js";

export const bayArea: CityGuide = {
  id: "bay-area",
  checked: "2026-12-06",
  intro:
    "Several cities, not one. Pick your campus first, then choose the train or bus line that connects home to it, because a Clipper card works on most of them.",
  transit: {
    modes: [
      {
        name: "BART",
        kind: "Metro",
        blurb:
          "Regional trains between San Francisco, Oakland, Berkeley and the East Bay and down the peninsula to the airport.",
        lines: [
          { name: "Yellow", color: "#ffe800" },
          { name: "Red", color: "#ed1c24" },
          { name: "Blue", color: "#00aeef" },
          { name: "Green", color: "#00a651" },
          { name: "Orange", color: "#f7941d" },
        ],
        url: "https://www.bart.gov",
      },
      {
        name: "Muni",
        kind: "Light rail",
        blurb: "San Francisco's buses, Metro light rail, historic streetcars and cable cars.",
        url: "https://www.sfmta.com",
      },
      {
        name: "Caltrain",
        kind: "Commuter rail",
        blurb:
          "Commuter rail from San Francisco to San Jose along the peninsula, with stops by Stanford.",
        url: "https://www.caltrain.com",
      },
      {
        name: "VTA",
        kind: "Light rail",
        blurb: "Buses and light rail in San Jose and Silicon Valley.",
        url: "https://www.vta.org",
      },
    ],
    passes: [
      {
        name: "Clipper card",
        who: "Everyone",
        blurb: "The reloadable card most Bay Area transit accepts.",
        url: "https://www.clippercard.com",
      },
      {
        name: "BART tickets and discounts",
        who: "Everyone",
        blurb: "BART's own page on tickets, fares and discounts.",
        url: "https://www.bart.gov/tickets",
      },
    ],
    apps: [{ label: "Transit (live arrivals)", url: "https://transitapp.com" }],
  },
  food: {
    areas: [
      {
        name: "Berkeley: Telegraph and Shattuck",
        budget: "cheap",
        blurb: "Student-priced eating around campus, with good coffee on the side.",
      },
      {
        name: "San Jose: Japantown and Santana Row area",
        budget: "mid",
        blurb: "A mix of old Japantown places and newer sit-down restaurants.",
      },
      {
        name: "San Francisco: the Mission and the Sunset",
        budget: "cheap",
        blurb: "Burritos, bakeries and cheap regional food on the way to everywhere.",
      },
      {
        name: "Oakland: Temescal and Lake Merritt",
        budget: "mid",
        blurb: "Neighbourhood restaurants and an excellent mix of cuisines.",
      },
      {
        name: "San Francisco: downtown and North Beach",
        budget: "special",
        blurb: "A celebration dinner or an old-school Italian night.",
      },
    ],
    michelin: {
      url: "https://guide.michelin.com/us/en/california/san-francisco/restaurants",
      starredUrl:
        "https://guide.michelin.com/us/en/california/san-francisco/restaurants/all-starred",
      bibUrl: "https://guide.michelin.com/us/en/california/san-francisco/restaurants/bib-gourmand",
      covered: true,
      note: "The guide covers the Bay Area under San Francisco; the starred page lists every starred restaurant.",
    },
  },
  community: {
    offices: [
      {
        label: "UC Berkeley: International Office",
        url: "https://internationaloffice.berkeley.edu",
      },
      { label: "Stanford: Bechtel International Center", url: "https://bechtel.stanford.edu" },
    ],
    meetupUrl: "https://www.meetup.com/find/?location=us--ca--San%20Francisco&source=GROUPS",
  },
  hoods: [
    {
      name: "Berkeley",
      campuses: "UC Berkeley",
      tags: ["lively", "walkable"],
      blurb:
        "A true college town. Rent near campus is high, so many students go a few BART stops out.",
      getting: "BART to Downtown Berkeley.",
    },
    {
      name: "San Jose",
      campuses: "San Jose State",
      tags: ["cheap", "lively"],
      blurb: "More room for the money than the city; downtown is a short walk from campus.",
      getting: "VTA light rail and Caltrain.",
    },
    {
      name: "Palo Alto and Mountain View",
      campuses: "Stanford, tech campuses",
      tags: ["quiet"],
      blurb: "Pricey and calm, with Caltrain nearby.",
      getting: "Caltrain and bikes.",
    },
    {
      name: "Oakland",
      campuses: "Commute to Berkeley and San Francisco",
      tags: ["cheap", "lively"],
      blurb: "Often cheaper than San Francisco and one BART ride away.",
      getting: "BART from Lake Merritt or 19th Street.",
    },
    {
      name: "San Francisco: Sunset and Richmond",
      campuses: "USF, UCSF, SF State",
      tags: ["quiet", "cheap"],
      blurb: "Foggy and calm neighbourhoods, a bus or Muni ride from campus.",
      getting: "Muni.",
    },
  ],
  essentials: [
    { label: "California DMV (ID and licence)", url: "https://www.dmv.ca.gov" },
    { label: "City and County of San Francisco", url: "https://www.sf.gov" },
  ],
};
