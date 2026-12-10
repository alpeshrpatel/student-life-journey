import { city, country } from "./types.ts";

/** North and Central America. See europe.ts for what `view`, `wiki` and `shot` mean. */
export const northAmerica = [
  country(
    "us",
    "United States",
    "USD",
    "Grand Canyon",
    {
      gov: ["USA.gov", "https://www.usa.gov/"],
      visa: [
        "U.S. visas (Department of State)",
        "https://travel.state.gov/content/travel/en/us-visas.html",
      ],
      study: ["EducationUSA", "https://educationusa.state.gov/"],
      stats: ["U.S. Census Bureau", "https://www.census.gov/"],
    },
    [
      city("New York", 40.7, -74.0, {
        guide: "new-york",
        labelLeft: true,
        wiki: "New York City",
        site: "https://www.nyc.gov/",
        unis: [
          ["Columbia University", "https://www.columbia.edu/"],
          ["New York University", "https://www.nyu.edu/"],
          ["City University of New York", "https://www.cuny.edu/"],
        ],
      }),
      city("Los Angeles", 34.1, -118.2, {
        guide: "los-angeles",
        labelLeft: true,
        site: "https://www.lacity.gov/",
        unis: [
          ["UCLA", "https://www.ucla.edu/"],
          ["University of Southern California", "https://www.usc.edu/"],
        ],
      }),
      city("Bay Area", 37.8, -122.4, {
        guide: "bay-area",
        wiki: "San Francisco Bay Area",
        unis: [
          ["Stanford University", "https://www.stanford.edu/"],
          ["UC Berkeley", "https://www.berkeley.edu/"],
          ["San José State University", "https://www.sjsu.edu/"],
        ],
      }),
      city("Boston", 42.4, -71.1, {
        guide: "boston",
        site: "https://www.boston.gov/",
        unis: [
          ["MIT", "https://www.mit.edu/"],
          ["Harvard University", "https://www.harvard.edu/"],
          ["Northeastern University", "https://www.northeastern.edu/"],
          ["Boston University", "https://www.bu.edu/"],
        ],
      }),
      city("Chicago", 41.9, -87.6, {
        labelLeft: true,
        guide: "chicago",
        site: "https://www.chicago.gov/",
        unis: [
          ["University of Chicago", "https://www.uchicago.edu/"],
          ["Northwestern University", "https://www.northwestern.edu/"],
          ["University of Illinois Chicago", "https://www.uic.edu/"],
        ],
      }),
      city("Seattle", 47.6, -122.3, {
        guide: "seattle",
        site: "https://www.seattle.gov/",
        unis: [["University of Washington", "https://www.washington.edu/"]],
      }),
      city("Dallas", 32.8, -96.8, {
        guide: "dallas",
        site: "https://dallascityhall.com/",
        unis: [
          ["UT Dallas", "https://www.utdallas.edu/"],
          ["Southern Methodist University", "https://www.smu.edu/"],
          ["UT Arlington", "https://www.uta.edu/"],
        ],
      }),
      city("Phoenix", 33.4, -112.1, {
        guide: "phoenix",
        wiki: "Phoenix, Arizona",
        site: "https://www.phoenix.gov/",
        unis: [["Arizona State University", "https://www.asu.edu/"]],
      }),
      city("Washington, D.C.", 38.9, -77.0, {
        shot: "File:Washington Monument and Reflecting Pool viewed from Lincoln Memorial.jpg",
        id: "washington-dc",
        wiki: "Washington, D.C.",
        site: "https://dc.gov/",
        unis: [
          ["Georgetown University", "https://www.georgetown.edu/"],
          ["George Washington University", "https://www.gwu.edu/"],
          ["American University", "https://www.american.edu/"],
        ],
      }),
      city("Atlanta", 33.7, -84.4, {
        site: "https://www.atlantaga.gov/",
        unis: [
          ["Georgia Tech", "https://www.gatech.edu/"],
          ["Emory University", "https://www.emory.edu/"],
          ["Georgia State University", "https://www.gsu.edu/"],
        ],
      }),
      city("Houston", 29.8, -95.4, {
        shot: "Houston downtown skyline Buffalo Bayou",
        site: "https://www.houstontx.gov/",
        unis: [
          ["Rice University", "https://www.rice.edu/"],
          ["University of Houston", "https://uh.edu/"],
        ],
      }),
      city("Austin", 30.3, -97.7, {
        wiki: "Austin, Texas",
        site: "https://www.austintexas.gov/",
        unis: [["University of Texas at Austin", "https://www.utexas.edu/"]],
      }),
      city("Miami", 25.8, -80.2, {
        shot: "File:Brickell skyline 2012.jpg",
        site: "https://www.miami.gov/",
        unis: [
          ["University of Miami", "https://welcome.miami.edu/"],
          ["Florida International University", "https://www.fiu.edu/"],
        ],
      }),
      city("Philadelphia", 40.0, -75.2, {
        site: "https://www.phila.gov/",
        unis: [
          ["University of Pennsylvania", "https://www.upenn.edu/"],
          ["Drexel University", "https://drexel.edu/"],
          ["Temple University", "https://www.temple.edu/"],
        ],
      }),
      city("San Diego", 32.7, -117.2, {
        shot: "San Diego skyline Coronado bay",
        site: "https://www.sandiego.gov/",
        unis: [
          ["UC San Diego", "https://ucsd.edu/"],
          ["San Diego State University", "https://www.sdsu.edu/"],
        ],
      }),
      city("Denver", 39.7, -105.0, {
        site: "https://www.denvergov.org/",
        unis: [
          ["University of Denver", "https://www.du.edu/"],
          ["CU Denver", "https://www.cudenver.edu/"],
        ],
      }),
    ],
  ),
  country(
    "ca",
    "Canada",
    "CAD",
    "Moraine Lake",
    {
      gov: ["Government of Canada", "https://www.canada.ca/en.html"],
      visa: [
        "Immigration, Refugees and Citizenship Canada",
        "https://www.canada.ca/en/immigration-refugees-citizenship.html",
      ],
      study: ["EduCanada", "https://www.educanada.ca/"],
      stats: ["Statistics Canada", "https://www.statcan.gc.ca/en/start"],
    },
    [
      city("Toronto", 43.7, -79.4, {
        guide: "toronto",
        labelLeft: true,
        site: "https://www.toronto.ca/",
        unis: [
          ["University of Toronto", "https://www.utoronto.ca/"],
          ["Toronto Metropolitan University", "https://www.torontomu.ca/"],
          ["York University", "https://www.yorku.ca/"],
        ],
      }),
      city("Vancouver", 49.3, -123.1, {
        labelLeft: true,
        site: "https://vancouver.ca/",
        unis: [
          ["University of British Columbia", "https://www.ubc.ca/"],
          ["Simon Fraser University", "https://www.sfu.ca/"],
        ],
      }),
      city("Montréal", 45.5, -73.6, {
        id: "montreal",
        wiki: "Montreal",
        site: "https://montreal.ca/en",
        unis: [
          ["McGill University", "https://www.mcgill.ca/"],
          ["Concordia University", "https://www.concordia.ca/"],
          ["Université de Montréal", "https://www.umontreal.ca/en/"],
        ],
      }),
      city("Ottawa", 45.4, -75.7, {
        site: "https://ottawa.ca/en",
        unis: [
          ["University of Ottawa", "https://www.uottawa.ca/en"],
          ["Carleton University", "https://carleton.ca/"],
        ],
      }),
      city("Calgary", 51.0, -114.1, {
        shot: "Calgary skyline Bow River",
        site: "https://www.calgary.ca/",
        unis: [["University of Calgary", "https://www.ucalgary.ca/"]],
      }),
      city("Edmonton", 53.5, -113.5, {
        site: "https://www.edmonton.ca/",
        unis: [["University of Alberta", "https://www.ualberta.ca/en/index.html"]],
      }),
      city("Waterloo", 43.5, -80.5, {
        shot: "File:Uptown Waterloo, Ontario.jpg",
        wiki: "Waterloo, Ontario",
        site: "https://www.waterloo.ca/",
        unis: [
          ["University of Waterloo", "https://uwaterloo.ca/"],
          ["Wilfrid Laurier University", "https://www.wlu.ca/"],
        ],
      }),
      city("Halifax", 44.6, -63.6, {
        wiki: "Halifax, Nova Scotia",
        site: "https://www.halifax.ca/",
        unis: [
          ["Dalhousie University", "https://www.dal.ca/"],
          ["Saint Mary's University", "https://www.smu.ca/"],
        ],
      }),
    ],
  ),
  country(
    "mx",
    "Mexico",
    "MXN",
    "Chichen Itza",
    {
      gov: ["Gobierno de México", "https://www.gob.mx/"],
      visa: ["National Migration Institute", "https://www.gob.mx/inm"],
      stats: ["INEGI", "https://www.inegi.org.mx/default.html"],
    },
    [
      city("Mexico City", 19.4, -99.1, {
        site: "https://www.cdmx.gob.mx/",
        unis: [["UNAM", "https://www.unam.mx/"]],
      }),
      city("Guadalajara", 20.7, -103.3, {
        site: "https://www.guadalajara.gob.mx/",
        unis: [["Universidad de Guadalajara", "https://www.udg.mx/en"]],
      }),
      city("Monterrey", 25.7, -100.3, {
        site: "https://www.monterrey.gob.mx/",
        unis: [["Tecnológico de Monterrey", "https://tec.mx/en"]],
      }),
    ],
  ),
  country(
    "cr",
    "Costa Rica",
    "CRC",
    "Arenal Volcano",
    {
      gov: ["Government of Costa Rica", "https://www.presidencia.go.cr/"],
      visa: ["Dirección General de Migración", "https://www.migracion.go.cr/"],
      stats: ["INEC", "https://inec.cr/"],
    },
    [
      city("San José", 9.9, -84.1, {
        shot: "San José Costa Rica National Theatre",
        id: "san-jose-cr",
        wiki: "San José, Costa Rica",
        site: "https://www.msj.go.cr/",
        unis: [["University of Costa Rica", "https://www.ucr.ac.cr/"]],
      }),
    ],
  ),
];
