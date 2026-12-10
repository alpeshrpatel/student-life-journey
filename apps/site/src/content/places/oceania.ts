import { city, country } from "./types.ts";

/** Oceania. See europe.ts for what `view`, `wiki` and `shot` mean. */
export const oceania = [
  country(
    "au",
    "Australia",
    "AUD",
    "Uluru",
    {
      gov: ["Australian Government", "https://www.australia.gov.au/"],
      visa: ["Department of Home Affairs", "https://immi.homeaffairs.gov.au/"],
      study: ["Study Australia", "https://www.studyaustralia.gov.au/"],
      stats: ["Australian Bureau of Statistics", "https://www.abs.gov.au/"],
    },
    [
      city("Sydney", -33.9, 151.2, {
        guide: "sydney",
        site: "https://www.cityofsydney.nsw.gov.au/",
        unis: [
          ["University of Sydney", "https://www.sydney.edu.au/"],
          ["UNSW Sydney", "https://www.unsw.edu.au/"],
          ["University of Technology Sydney", "https://www.uts.edu.au/"],
        ],
      }),
      city("Melbourne", -37.8, 145.0, {
        site: "https://www.melbourne.vic.gov.au/",
        unis: [
          ["University of Melbourne", "https://www.unimelb.edu.au/"],
          ["Monash University", "https://www.monash.edu/"],
          ["RMIT University", "https://www.rmit.edu.au/"],
        ],
      }),
      city("Brisbane", -27.5, 153.0, {
        site: "https://www.brisbane.qld.gov.au/",
        unis: [
          ["University of Queensland", "https://www.uq.edu.au/"],
          ["Queensland University of Technology", "https://www.qut.edu.au/"],
        ],
      }),
      city("Perth", -32.0, 115.9, {
        site: "https://www.cityofperth.wa.gov.au/",
        unis: [
          ["University of Western Australia", "https://www.uwa.edu.au/"],
          ["Curtin University", "https://www.curtin.edu.au/"],
        ],
      }),
      city("Adelaide", -34.9, 138.6, {
        site: "https://www.cityofadelaide.com.au/",
        unis: [
          ["University of Adelaide", "https://www.adelaide.edu.au/"],
          ["University of South Australia", "https://www.unisa.edu.au/"],
        ],
      }),
      city("Canberra", -35.3, 149.1, {
        site: "https://www.act.gov.au/",
        unis: [["Australian National University", "https://www.anu.edu.au/"]],
      }),
    ],
  ),
  country(
    "nz",
    "New Zealand",
    "NZD",
    "Milford Sound",
    {
      gov: ["New Zealand Government", "https://www.govt.nz/"],
      visa: ["Immigration New Zealand", "https://www.immigration.govt.nz/"],
      study: ["Education New Zealand", "https://www.studywithnewzealand.govt.nz/"],
      stats: ["Stats NZ", "https://www.stats.govt.nz/"],
    },
    [
      city("Auckland", -36.8, 174.8, {
        site: "https://www.aucklandcouncil.govt.nz/",
        unis: [
          ["University of Auckland", "https://www.auckland.ac.nz/en.html"],
          ["Auckland University of Technology", "https://www.aut.ac.nz/"],
        ],
      }),
      city("Wellington", -41.3, 174.8, {
        site: "https://wellington.govt.nz/",
        unis: [["Victoria University of Wellington", "https://www.wgtn.ac.nz/"]],
      }),
      city("Christchurch", -43.5, 172.6, {
        site: "https://ccc.govt.nz/",
        unis: [["University of Canterbury", "https://www.canterbury.ac.nz/"]],
      }),
      city("Dunedin", -45.9, 170.5, {
        site: "https://www.dunedin.govt.nz/",
        unis: [["University of Otago", "https://www.otago.ac.nz/"]],
      }),
      city("Hamilton", -37.8, 175.3, {
        shot: "File:Te Parapara Maori Garden, Hamilton Gardens, New Zealand 17.jpg",
        wiki: "Hamilton, New Zealand",
        site: "https://hamilton.govt.nz/",
        unis: [["University of Waikato", "https://www.waikato.ac.nz/"]],
      }),
    ],
  ),
];
