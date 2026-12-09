/**
 * City hubs on the Resources page. Subreddits are long-standing city and campus communities.
 * Facebook links open Facebook's own group search: we do not list single groups, because we cannot
 * check who runs them.
 */
export interface City {
  id: string;
  name: string;
  /** "City, ST", used to build map, food and group searches. */
  place: string;
  universities: string;
  subreddits: readonly string[];
  facebookSearches: readonly string[];
  transit: { name: string; url: string };
  /** Wikimedia Commons search used by `scripts/fetch-assets.mjs`. */
  photoQuery: string;
}

export const cities: readonly City[] = [
  {
    id: "phoenix",
    name: "Phoenix",
    place: "Phoenix, AZ",
    universities: "Arizona State University and nearby campuses",
    subreddits: ["phoenix", "Tempe", "ASU"],
    facebookSearches: [
      "Indian students Arizona State University",
      "Tempe housing roommates",
      "Phoenix international students",
    ],
    transit: { name: "Valley Metro", url: "https://www.valleymetro.org" },
    photoQuery: "Phoenix Arizona downtown skyline",
  },
  {
    id: "new-york",
    name: "New York",
    place: "New York, NY",
    universities: "Columbia, NYU, CUNY and others",
    subreddits: ["nyc", "AskNYC", "NYCapartments"],
    facebookSearches: [
      "Indian students New York",
      "NYC student housing roommates",
      "Columbia NYU international students",
    ],
    transit: { name: "MTA", url: "https://www.mta.info" },
    photoQuery: "Manhattan view from Top of the Rock Empire State Building",
  },
  {
    id: "boston",
    name: "Boston",
    place: "Boston, MA",
    universities: "Northeastern, BU, MIT, Harvard and others",
    subreddits: ["boston", "bostonhousing", "NEU"],
    facebookSearches: [
      "Indian students Boston",
      "Boston student housing roommates",
      "Northeastern University international students",
    ],
    transit: { name: "MBTA", url: "https://www.mbta.com" },
    photoQuery: "Boston skyline Charles River",
  },
  {
    id: "bay-area",
    name: "Bay Area",
    place: "San Francisco, CA",
    universities: "UC Berkeley, Stanford, San Jose State and others",
    subreddits: ["bayarea", "sanfrancisco", "SJSU"],
    facebookSearches: [
      "Indian students Bay Area",
      "San Jose State housing roommates",
      "Berkeley international students",
    ],
    transit: { name: "BART", url: "https://www.bart.gov" },
    photoQuery: "Golden Gate Bridge blue sky Marin Headlands",
  },
  {
    id: "los-angeles",
    name: "Los Angeles",
    place: "Los Angeles, CA",
    universities: "USC, UCLA, Cal State LA and others",
    subreddits: ["LosAngeles", "AskLosAngeles", "USC"],
    facebookSearches: [
      "Indian students Los Angeles",
      "USC housing roommates",
      "UCLA international students",
    ],
    transit: { name: "LA Metro", url: "https://www.metro.net" },
    photoQuery: "Los Angeles downtown skyline",
  },
  {
    id: "chicago",
    name: "Chicago",
    place: "Chicago, IL",
    universities: "UIC, Illinois Tech, Northwestern, UChicago and others",
    subreddits: ["chicago", "AskChicago", "chicagoapartments"],
    facebookSearches: [
      "Indian students Chicago",
      "UIC housing roommates",
      "Illinois Tech international students",
    ],
    transit: { name: "CTA", url: "https://www.transitchicago.com" },
    photoQuery: "Chicago skyline Lake Michigan",
  },
  {
    id: "dallas",
    name: "Dallas",
    place: "Dallas, TX",
    universities: "UT Dallas, UT Arlington, UNT and others",
    subreddits: ["Dallas", "askdfw", "utdallas"],
    facebookSearches: [
      "Indian students UT Dallas",
      "UT Arlington housing roommates",
      "Dallas international students",
    ],
    transit: { name: "DART", url: "https://www.dart.org" },
    photoQuery: "Dallas skyline Reunion Tower",
  },
  {
    id: "seattle",
    name: "Seattle",
    place: "Seattle, WA",
    universities: "University of Washington, Seattle University and others",
    subreddits: ["Seattle", "SeattleWA", "udub"],
    facebookSearches: [
      "Indian students Seattle",
      "University of Washington housing roommates",
      "Seattle international students",
    ],
    transit: { name: "King County Metro", url: "https://kingcounty.gov/en/dept/metro" },
    photoQuery: "Seattle skyline Space Needle",
  },
  {
    id: "toronto",
    name: "Toronto",
    place: "Toronto, ON",
    universities: "University of Toronto, Toronto Metropolitan, York, Seneca and others",
    subreddits: ["toronto", "askTO", "UofT"],
    facebookSearches: [
      "Indian students Toronto",
      "Toronto student housing roommates",
      "University of Toronto international students",
    ],
    transit: { name: "TTC", url: "https://www.ttc.ca" },
    photoQuery: "Toronto skyline CN Tower from Toronto Islands",
  },
  {
    id: "london",
    name: "London",
    place: "London, UK",
    universities: "UCL, King's, Imperial, LSE, Queen Mary and others",
    subreddits: ["london", "AskUK", "UniUK"],
    facebookSearches: [
      "Indian students London",
      "London student flatshare",
      "UCL international students",
    ],
    transit: { name: "TfL", url: "https://tfl.gov.uk" },
    photoQuery: "Tower Bridge London blue sky",
  },
  {
    id: "sydney",
    name: "Sydney",
    place: "Sydney, NSW",
    universities: "University of Sydney, UNSW, UTS, Macquarie and others",
    subreddits: ["sydney", "unsw", "usyd"],
    facebookSearches: [
      "Indian students Sydney",
      "Sydney share house rooms",
      "UNSW international students",
    ],
    transit: { name: "Transport for NSW", url: "https://transportnsw.info" },
    photoQuery: "Sydney Harbour Bridge and Opera House from Mrs Macquarie",
  },
];
