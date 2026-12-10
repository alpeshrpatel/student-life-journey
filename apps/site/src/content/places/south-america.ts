import { city, country } from "./types.ts";

/** South America. See europe.ts for what `view`, `wiki` and `shot` mean. */
export const southAmerica = [
  country(
    "br",
    "Brazil",
    "BRL",
    "Iguazu Falls",
    {
      gov: ["Gov.br", "https://www.gov.br/en"],
      visa: ["Ministry of Foreign Affairs", "https://www.gov.br/mre/en"],
      stats: ["IBGE", "https://www.ibge.gov.br/en/"],
    },
    [
      city("São Paulo", -23.6, -46.6, {
        shot: "São Paulo skyline Avenida Paulista",
        site: "https://www.capital.sp.gov.br/",
        unis: [
          ["University of São Paulo", "https://www5.usp.br/"],
          ["Fundação Getulio Vargas", "https://portal.fgv.br/"],
        ],
      }),
      city("Rio de Janeiro", -22.9, -43.2, {
        site: "https://prefeitura.rio/",
        unis: [
          ["Federal University of Rio de Janeiro", "https://ufrj.br/"],
          ["PUC-Rio", "https://www.puc-rio.br/"],
        ],
      }),
      city("Brasília", -15.8, -47.9, {
        id: "brasilia",
        wiki: "Brasília",
        unis: [["University of Brasília", "https://www.unb.br/"]],
      }),
    ],
  ),
  country(
    "cl",
    "Chile",
    "CLP",
    "Torres del Paine",
    {
      gov: ["Gobierno de Chile", "https://www.gob.cl/"],
      visa: ["Servicio Nacional de Migraciones", "https://serviciomigraciones.cl/"],
      stats: ["INE Chile", "https://www.ine.gob.cl/"],
    },
    [
      city("Santiago", -33.4, -70.7, {
        id: "santiago",
        wiki: "Santiago",
        unis: [
          ["Universidad de Chile", "https://uchile.cl/"],
          ["Pontificia Universidad Católica de Chile", "https://www.uc.cl/"],
        ],
      }),
    ],
  ),
  country(
    "ar",
    "Argentina",
    "ARS",
    "Perito Moreno Glacier",
    {
      gov: ["Argentina.gob.ar", "https://www.argentina.gob.ar/"],
      visa: [
        "Dirección Nacional de Migraciones",
        "https://www.argentina.gob.ar/interior/migraciones",
      ],
      stats: ["INDEC", "https://www.indec.gob.ar/"],
    },
    [
      city("Buenos Aires", -34.6, -58.4, {
        shot: "Buenos Aires Obelisco Avenida 9 de Julio",
        site: "https://buenosaires.gob.ar/",
        unis: [
          ["Universidad de Buenos Aires", "https://www.uba.ar/"],
          ["Instituto Tecnológico de Buenos Aires", "https://www.itba.edu.ar/"],
        ],
      }),
      city("Córdoba", -31.4, -64.2, {
        id: "cordoba-ar",
        wiki: "Córdoba, Argentina",
        site: "https://cordoba.gob.ar/",
        unis: [["Universidad Nacional de Córdoba", "https://www.unc.edu.ar/"]],
      }),
    ],
  ),
  country(
    "co",
    "Colombia",
    "COP",
    "File:Cartagena, Colombia (5049256137).jpg",
    {
      gov: ["Gov.co", "https://www.gov.co/"],
      visa: ["Ministry of Foreign Affairs", "https://www.cancilleria.gov.co/"],
      stats: ["DANE", "https://www.dane.gov.co/"],
    },
    [
      city("Bogotá", 4.7, -74.1, {
        id: "bogota",
        wiki: "Bogotá",
        site: "https://bogota.gov.co/",
        unis: [
          ["Universidad Nacional de Colombia", "https://unal.edu.co/"],
          ["Universidad de los Andes", "https://uniandes.edu.co/en"],
        ],
      }),
      city("Medellín", 6.2, -75.6, {
        id: "medellin",
        wiki: "Medellín",
        site: "https://www.medellin.gov.co/",
        unis: [["Universidad de Antioquia", "https://www.udea.edu.co/"]],
      }),
    ],
  ),
  country(
    "pe",
    "Peru",
    "PEN",
    "Machu Picchu",
    {
      gov: ["Gob.pe", "https://www.gob.pe/"],
      visa: ["Migraciones", "https://www.gob.pe/migraciones"],
      stats: ["INEI", "https://www.gob.pe/inei"],
    },
    [
      city("Lima", -12.0, -77.0, {
        site: "https://www.gob.pe/munilima",
        unis: [
          ["Pontificia Universidad Católica del Perú", "https://www.pucp.edu.pe/"],
          ["Universidad Nacional Mayor de San Marcos", "https://www.unmsm.edu.pe/"],
        ],
      }),
    ],
  ),
  country(
    "uy",
    "Uruguay",
    "UYU",
    "File:Colonia del Sacramento1 - Uruguay.jpg",
    {
      gov: ["Gub.uy", "https://www.gub.uy/"],
      visa: ["Ministry of Foreign Affairs", "https://www.gub.uy/ministerio-relaciones-exteriores/"],
      stats: [
        "National Institute of Statistics",
        "https://www.gub.uy/instituto-nacional-estadistica/",
      ],
    },
    [
      city("Montevideo", -34.9, -56.2, {
        site: "https://montevideo.gub.uy/",
        unis: [["Universidad de la República", "https://udelar.edu.uy/"]],
      }),
    ],
  ),
];
