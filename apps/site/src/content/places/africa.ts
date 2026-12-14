import { city, country } from "./types.ts";

/** Africa. See europe.ts for what `view`, `wiki` and `shot` mean. */
export const africa = [
  country(
    "ke",
    "Kenya",
    "KES",
    "Maasai Mara",
    {
      gov: ["Kenya's official portal", "https://www.kenya.go.ke/"],
      visa: ["Kenya eTA", "https://www.etakenya.go.ke/"],
      stats: ["Kenya National Bureau of Statistics", "https://www.knbs.or.ke/"],
    },
    [
      city("Nairobi", -1.3, 36.8, {
        site: "https://nairobi.go.ke/",
        unis: [
          ["University of Nairobi", "https://www.uonbi.ac.ke/"],
          ["Strathmore University", "https://strathmore.edu/"],
        ],
      }),
    ],
  ),
  country(
    "za",
    "South Africa",
    "ZAR",
    "Table Mountain",
    {
      gov: ["South African Government", "https://www.gov.za/"],
      visa: ["Department of Home Affairs", "https://www.dha.gov.za/"],
      stats: ["Statistics South Africa", "https://www.statssa.gov.za/"],
    },
    [
      city("Cape Town", -33.9, 18.4, {
        site: "https://www.capetown.gov.za/",
        unis: [
          ["University of Cape Town", "https://www.uct.ac.za/"],
          ["Stellenbosch University", "https://www.su.ac.za/en"],
        ],
      }),
      city("Johannesburg", -26.2, 28.0, {
        site: "https://joburg.org.za/",
        unis: [["University of the Witwatersrand", "https://www.wits.ac.za/"]],
      }),
      city("Pretoria", -25.7, 28.2, {
        site: "https://www.tshwane.gov.za/",
        unis: [["University of Pretoria", "https://www.up.ac.za/"]],
      }),
      city("Durban", -29.9, 31.0, {
        site: "https://www.durban.gov.za/",
        unis: [["University of KwaZulu-Natal", "https://ukzn.ac.za/"]],
      }),
    ],
  ),
  country(
    "ng",
    "Nigeria",
    "NGN",
    "Zuma Rock",
    {
      gov: ["Federal Republic of Nigeria", "https://nigeria.gov.ng/"],
      visa: ["Nigeria Immigration Service", "https://immigration.gov.ng/"],
      stats: ["National Bureau of Statistics", "https://nigerianstat.gov.ng/"],
    },
    [
      city("Lagos", 6.5, 3.4, {
        site: "https://lagosstate.gov.ng/",
        unis: [["University of Lagos", "https://unilag.edu.ng/"]],
      }),
      city("Abuja", 9.1, 7.4, {
        shot: "File:AbujaNationalMosque.jpg",
        unis: [["University of Abuja", "https://uniabuja.edu.ng/"]],
      }),
    ],
  ),
  country(
    "gh",
    "Ghana",
    "GHS",
    "Cape Coast Castle",
    {
      gov: ["Government of Ghana", "https://www.ghana.gov.gh/"],
      visa: ["Ghana Immigration Service", "https://www.ghanaimmigration.org/"],
      stats: ["Ghana Statistical Service", "https://statsghana.gov.gh/"],
    },
    [
      city("Accra", 5.6, -0.2, {
        shot: "File:Black star square (ii-(3).jpg",
        site: "https://ama.gov.gh/",
        unis: [
          ["University of Ghana", "https://www.ug.edu.gh/"],
          ["Ashesi University", "https://www.ashesi.edu.gh/"],
        ],
      }),
    ],
  ),
  country(
    "eg",
    "Egypt",
    "EGP",
    "Giza pyramid complex",
    {
      gov: ["Egypt's official portal", "https://www.egypt.gov.eg/english/home.aspx"],
      visa: ["Egypt e-Visa", "https://visa2egypt.gov.eg/"],
      stats: ["CAPMAS", "https://www.capmas.gov.eg/"],
    },
    [
      city("Cairo", 30.0, 31.2, {
        unis: [
          ["Cairo University", "https://cu.edu.eg/"],
          ["The American University in Cairo", "https://www.aucegypt.edu/"],
        ],
      }),
    ],
  ),
  country(
    "ma",
    "Morocco",
    "MAD",
    "Chefchaouen",
    {
      gov: ["Maroc.ma", "https://www.maroc.ma/en"],
      visa: ["Ministry of Foreign Affairs", "https://www.diplomatie.ma/en"],
      stats: ["High Commission for Planning", "https://www.hcp.ma/"],
    },
    [
      city("Casablanca", 33.6, -7.6, {
        unis: [["Hassan II University of Casablanca", "https://www.univh2c.ma/"]],
      }),
      city("Rabat", 34.0, -6.8, {
        unis: [["Mohammed V University in Rabat", "https://www.um5.ac.ma/"]],
      }),
    ],
  ),
  country(
    "rw",
    "Rwanda",
    "RWF",
    "File:Volcanoes National Park Rwanda.jpg",
    {
      gov: ["Government of Rwanda", "https://www.gov.rw/"],
      visa: ["Directorate General of Immigration and Emigration", "https://www.migration.gov.rw/"],
      stats: ["National Institute of Statistics", "https://www.statistics.gov.rw/"],
    },
    [
      city("Kigali", -1.9, 30.1, {
        site: "https://www.kigalicity.gov.rw/",
        unis: [["University of Rwanda", "https://www.ur.ac.rw/"]],
      }),
    ],
  ),
  country(
    "mu",
    "Mauritius",
    "MUR",
    "Le Morne Brabant",
    {
      gov: ["Government of Mauritius", "https://www.govmu.org/"],
      visa: ["Passport and Immigration Office", "https://passport.govmu.org/"],
      stats: ["Statistics Mauritius", "https://statsmauritius.govmu.org/"],
    },
    [
      city("Port Louis", -20.2, 57.5, {
        shot: "File:Mauritius Port-Louis CaudanWaterfront.JPG",
        unis: [["University of Mauritius", "https://www.uom.ac.mu/"]],
      }),
    ],
  ),
];
