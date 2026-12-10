import { city, country } from "./types.ts";

/**
 * Europe. A country's `view` is the Wikipedia article of one famous place there: its lead picture is
 * the country's photo. A city's photo is its own article's lead picture unless `shot` says otherwise.
 */
export const europe = [
  country(
    "gb",
    "United Kingdom",
    "GBP",
    "Stonehenge",
    {
      gov: ["GOV.UK", "https://www.gov.uk/"],
      visa: ["Visas and immigration (GOV.UK)", "https://www.gov.uk/browse/visas-immigration"],
      study: ["Study UK (British Council)", "https://study-uk.britishcouncil.org/"],
      stats: ["Office for National Statistics", "https://www.ons.gov.uk/"],
    },
    [
      city("London", 51.5, -0.1, {
        guide: "london",
        site: "https://www.london.gov.uk/",
        unis: [
          ["Imperial College London", "https://www.imperial.ac.uk/"],
          ["UCL", "https://www.ucl.ac.uk/"],
          ["King's College London", "https://www.kcl.ac.uk/"],
          ["London School of Economics", "https://www.lse.ac.uk/"],
        ],
      }),
      city("Manchester", 53.5, -2.2, {
        labelAbove: true,
        shot: "Manchester Town Hall Albert Square",
        site: "https://www.manchester.gov.uk/",
        unis: [
          ["University of Manchester", "https://www.manchester.ac.uk/"],
          ["Manchester Metropolitan University", "https://www.mmu.ac.uk/"],
        ],
      }),
      city("Edinburgh", 55.9, -3.2, {
        site: "https://www.edinburgh.gov.uk/",
        unis: [
          ["University of Edinburgh", "https://www.ed.ac.uk/"],
          ["Heriot-Watt University", "https://www.hw.ac.uk/"],
          ["Edinburgh Napier University", "https://www.napier.ac.uk/"],
        ],
      }),
      city("Birmingham", 52.5, -1.9, {
        shot: "Birmingham Bullring Rotunda city centre",
        wiki: "Birmingham",
        site: "https://www.birmingham.gov.uk/",
        unis: [
          ["University of Birmingham", "https://www.birmingham.ac.uk/"],
          ["Aston University", "https://www.aston.ac.uk/"],
        ],
      }),
      city("Glasgow", 55.9, -4.3, {
        site: "https://www.glasgow.gov.uk/",
        unis: [
          ["University of Glasgow", "https://www.gla.ac.uk/"],
          ["University of Strathclyde", "https://www.strath.ac.uk/"],
        ],
      }),
      city("Bristol", 51.5, -2.6, {
        site: "https://www.bristol.gov.uk/",
        unis: [
          ["University of Bristol", "https://www.bristol.ac.uk/"],
          ["UWE Bristol", "https://www.uwe.ac.uk/"],
        ],
      }),
      city("Cambridge", 52.2, 0.1, {
        wiki: "Cambridge",
        site: "https://www.cambridge.gov.uk/",
        unis: [["University of Cambridge", "https://www.cam.ac.uk/"]],
      }),
      city("Oxford", 51.8, -1.3, {
        site: "https://www.oxford.gov.uk/",
        unis: [
          ["University of Oxford", "https://www.ox.ac.uk/"],
          ["Oxford Brookes University", "https://www.brookes.ac.uk/"],
        ],
      }),
      city("Leeds", 53.8, -1.5, {
        shot: "Leeds Town Hall",
        site: "https://www.leeds.gov.uk/",
        unis: [
          ["University of Leeds", "https://www.leeds.ac.uk/"],
          ["Leeds Beckett University", "https://www.leedsbeckett.ac.uk/"],
        ],
      }),
      city("Cardiff", 51.5, -3.2, {
        shot: "Cardiff Castle Wales",
        site: "https://www.cardiff.gov.uk/",
        unis: [["Cardiff University", "https://www.cardiff.ac.uk/"]],
      }),
    ],
  ),
  country(
    "ie",
    "Ireland",
    "EUR",
    "Cliffs of Moher",
    {
      gov: ["Government of Ireland", "https://www.gov.ie/"],
      visa: ["Irish Immigration Service", "https://www.irishimmigration.ie/"],
      study: ["Education in Ireland", "https://www.educationinireland.com/"],
      stats: ["Central Statistics Office", "https://www.cso.ie/en/"],
    },
    [
      city("Dublin", 53.3, -6.3, {
        site: "https://www.dublincity.ie/",
        unis: [
          ["Trinity College Dublin", "https://www.tcd.ie/"],
          ["University College Dublin", "https://www.ucd.ie/"],
          ["Dublin City University", "https://www.dcu.ie/"],
        ],
      }),
      city("Cork", 51.9, -8.5, {
        wiki: "Cork (city)",
        site: "https://www.corkcity.ie/",
        unis: [
          ["University College Cork", "https://www.ucc.ie/"],
          ["Munster Technological University", "https://www.mtu.ie/"],
        ],
      }),
      city("Galway", 53.3, -9.1, {
        shot: "File:Entering the Latin Quarter in Galway - geograph.org.uk - 7583111.jpg",
        site: "https://www.galwaycity.ie/",
        unis: [["University of Galway", "https://www.universityofgalway.ie/"]],
      }),
      city("Limerick", 52.7, -8.6, {
        shot: "Limerick King John's Castle Shannon",
        wiki: "Limerick",
        site: "https://www.limerick.ie/",
        unis: [["University of Limerick", "https://www.ul.ie/"]],
      }),
    ],
  ),
  country(
    "nl",
    "Netherlands",
    "EUR",
    "Kinderdijk",
    {
      gov: ["Government of the Netherlands", "https://www.government.nl/"],
      visa: ["Immigration and Naturalisation Service (IND)", "https://ind.nl/en"],
      study: ["Study in NL (Nuffic)", "https://www.studyinnl.org/"],
      stats: ["Statistics Netherlands (CBS)", "https://www.cbs.nl/en-gb"],
    },
    [
      city("Amsterdam", 52.4, 4.9, {
        labelAbove: true,
        site: "https://www.amsterdam.nl/en/",
        unis: [
          ["University of Amsterdam", "https://www.uva.nl/en"],
          ["Vrije Universiteit Amsterdam", "https://vu.nl/en"],
        ],
      }),
      city("Rotterdam", 51.9, 4.5, {
        site: "https://www.rotterdam.nl/en",
        unis: [["Erasmus University Rotterdam", "https://www.eur.nl/en"]],
      }),
      city("Utrecht", 52.1, 5.1, {
        shot: "Utrecht Oudegracht Dom Tower",
        site: "https://www.utrecht.nl/",
        unis: [["Utrecht University", "https://www.uu.nl/en"]],
      }),
      city("Eindhoven", 51.4, 5.5, {
        site: "https://www.eindhoven.nl/",
        unis: [["Eindhoven University of Technology", "https://www.tue.nl/en/"]],
      }),
      city("Delft", 52.0, 4.4, {
        site: "https://www.delft.nl/",
        unis: [["Delft University of Technology", "https://www.tudelft.nl/en/"]],
      }),
      city("Groningen", 53.2, 6.6, {
        site: "https://gemeente.groningen.nl/",
        unis: [["University of Groningen", "https://www.rug.nl/"]],
      }),
      city("The Hague", 52.1, 4.3, {
        site: "https://www.denhaag.nl/en",
        unis: [["The Hague University of Applied Sciences", "https://www.thuas.com/"]],
      }),
    ],
  ),
  country(
    "fr",
    "France",
    "EUR",
    "Mont-Saint-Michel",
    {
      gov: ["Gouvernement", "https://www.info.gouv.fr/"],
      visa: ["France-Visas", "https://france-visas.gouv.fr/en_US/web/france-visas"],
      study: ["Campus France", "https://www.campusfrance.org/en"],
      stats: ["INSEE", "https://www.insee.fr/en/accueil"],
    },
    [
      city("Paris", 48.9, 2.4, {
        site: "https://www.paris.fr/",
        unis: [
          ["Sorbonne University", "https://www.sorbonne-universite.fr/en"],
          ["Université PSL", "https://psl.eu/en"],
          ["Sciences Po", "https://www.sciencespo.fr/en/"],
        ],
      }),
      city("Lyon", 45.8, 4.8, {
        site: "https://www.lyon.fr/",
        unis: [
          ["Université Claude Bernard Lyon 1", "https://www.univ-lyon1.fr/"],
          ["emlyon business school", "https://em-lyon.com/en"],
        ],
      }),
      city("Toulouse", 43.6, 1.4, {
        site: "https://metropole.toulouse.fr/",
        unis: [["Université de Toulouse", "https://www.utoulouse.fr/"]],
      }),
      city("Marseille", 43.3, 5.4, {
        site: "https://www.marseille.fr/",
        unis: [["Aix-Marseille University", "https://www.univ-amu.fr/en"]],
      }),
      city("Lille", 50.6, 3.1, {
        shot: "Lille Grand Place Vieille Bourse",
        site: "https://www.lille.fr/",
        unis: [["University of Lille", "https://www.univ-lille.fr/en/"]],
      }),
      city("Grenoble", 45.2, 5.7, {
        shot: "File:Grenoble and its cable car (14981445417).jpg",
        site: "https://www.grenoble.fr/",
        unis: [["Université Grenoble Alpes", "https://www.univ-grenoble-alpes.fr/en/"]],
      }),
    ],
  ),
  country(
    "de",
    "Germany",
    "EUR",
    "Neuschwanstein Castle",
    {
      gov: ["Federal Government", "https://www.bundesregierung.de/breg-en"],
      visa: [
        "Visa service (Federal Foreign Office)",
        "https://www.auswaertiges-amt.de/en/visa-service",
      ],
      study: ["DAAD", "https://www.daad.de/en/"],
      stats: [
        "Federal Statistical Office (Destatis)",
        "https://www.destatis.de/EN/Home/_node.html",
      ],
    },
    [
      city("Berlin", 52.5, 13.4, {
        site: "https://www.berlin.de/",
        unis: [
          ["Technische Universität Berlin", "https://www.tu.berlin/en/"],
          ["Humboldt University of Berlin", "https://www.hu-berlin.de/en"],
          ["Freie Universität Berlin", "https://www.fu-berlin.de/en/"],
        ],
      }),
      city("Munich", 48.1, 11.6, {
        site: "https://www.muenchen.de/",
        unis: [
          ["Technical University of Munich", "https://www.tum.de/en/"],
          ["LMU Munich", "https://www.lmu.de/en/"],
        ],
      }),
      city("Hamburg", 53.6, 10.0, {
        site: "https://www.hamburg.de/",
        unis: [
          ["Universität Hamburg", "https://www.uni-hamburg.de/en.html"],
          ["Hamburg University of Technology", "https://www.tuhh.de/tuhh/en"],
        ],
      }),
      city("Frankfurt", 50.1, 8.7, {
        site: "https://frankfurt.de/",
        unis: [
          ["Goethe University Frankfurt", "https://www.uni-frankfurt.de/en"],
          ["Frankfurt School of Finance & Management", "https://www.frankfurt-school.de/en/home"],
        ],
      }),
      city("Cologne", 50.9, 7.0, {
        site: "https://www.stadt-koeln.de/",
        unis: [["University of Cologne", "https://www.uni-koeln.de/en/"]],
      }),
      city("Stuttgart", 48.8, 9.2, {
        site: "https://www.stuttgart.de/",
        unis: [["University of Stuttgart", "https://www.uni-stuttgart.de/en/"]],
      }),
      city("Aachen", 50.8, 6.1, {
        site: "https://www.aachen.de/",
        unis: [["RWTH Aachen University", "https://www.rwth-aachen.de/"]],
      }),
      city("Dresden", 51.1, 13.7, {
        site: "https://www.dresden.de/",
        unis: [["TU Dresden", "https://tu-dresden.de/"]],
      }),
    ],
  ),
  country(
    "es",
    "Spain",
    "EUR",
    "Alhambra",
    {
      gov: ["La Moncloa (Government of Spain)", "https://www.lamoncloa.gob.es/"],
      visa: ["Ministry of Foreign Affairs", "https://www.exteriores.gob.es/en/Paginas/index.aspx"],
      stats: ["National Statistics Institute (INE)", "https://www.ine.es/en/"],
    },
    [
      city("Madrid", 40.4, -3.7, {
        site: "https://www.madrid.es/",
        unis: [
          ["Universidad Complutense de Madrid", "https://www.ucm.es/"],
          ["Universidad Autónoma de Madrid", "https://www.uam.es/"],
          ["IE University", "https://www.ie.edu/university/"],
        ],
      }),
      city("Barcelona", 41.4, 2.2, {
        site: "https://www.barcelona.cat/en/",
        unis: [
          ["Universitat de Barcelona", "https://web.ub.edu/web/ub/"],
          ["Universitat Politècnica de Catalunya", "https://www.upc.edu/en"],
          ["Universitat Pompeu Fabra", "https://www.upf.edu/"],
        ],
      }),
      city("Valencia", 39.5, -0.4, {
        shot: "Valencia City of Arts and Sciences",
        wiki: "Valencia",
        site: "https://www.valencia.es/",
        unis: [
          ["Universitat de València", "https://www.uv.es/"],
          ["Universitat Politècnica de València", "https://www.upv.es/"],
        ],
      }),
      city("Seville", 37.4, -6.0, {
        site: "https://www.sevilla.org/",
        unis: [["Universidad de Sevilla", "https://www.us.es/"]],
      }),
    ],
  ),
  country(
    "pt",
    "Portugal",
    "EUR",
    "Pena Palace",
    {
      gov: ["Government of Portugal", "https://www.portugal.gov.pt/"],
      visa: ["AIMA (immigration and asylum agency)", "https://aima.gov.pt/en"],
      study: ["Study in Portugal", "https://www.studyinportugal.edu.pt/"],
      stats: ["Statistics Portugal (INE)", "https://www.ine.pt/"],
    },
    [
      city("Lisbon", 38.7, -9.1, {
        site: "https://www.lisboa.pt/",
        unis: [
          ["University of Lisbon", "https://www.ulisboa.pt/en"],
          ["NOVA University Lisbon", "https://www.unl.pt/en"],
        ],
      }),
      city("Porto", 41.1, -8.6, {
        site: "https://www.cm-porto.pt/",
        unis: [["University of Porto", "https://www.up.pt/portal/en/"]],
      }),
      city("Coimbra", 40.2, -8.4, {
        site: "https://www.cm-coimbra.pt/",
        unis: [["University of Coimbra", "https://www.uc.pt/en/"]],
      }),
    ],
  ),
  country(
    "it",
    "Italy",
    "EUR",
    "Positano",
    {
      gov: ["Government of Italy", "https://www.governo.it/en"],
      visa: ["Visa for Italy (Ministry of Foreign Affairs)", "https://vistoperitalia.esteri.it/"],
      study: ["Study in Italy", "https://studyinitaly.esteri.it/"],
      stats: ["ISTAT", "https://www.istat.it/en/"],
    },
    [
      city("Milan", 45.5, 9.2, {
        site: "https://www.comune.milano.it/",
        unis: [
          ["Politecnico di Milano", "https://www.polimi.it/en"],
          ["Bocconi University", "https://www.unibocconi.it/en"],
          ["University of Milan", "https://www.unimi.it/en"],
        ],
      }),
      city("Rome", 41.9, 12.5, {
        site: "https://www.comune.roma.it/",
        unis: [["Sapienza University of Rome", "https://www.uniroma1.it/en"]],
      }),
      city("Turin", 45.1, 7.7, {
        site: "https://www.comune.torino.it/",
        unis: [["Politecnico di Torino", "https://www.polito.it/en"]],
      }),
      city("Bologna", 44.5, 11.3, {
        site: "https://www.comune.bologna.it/",
        unis: [["University of Bologna", "https://www.unibo.it/en"]],
      }),
      city("Florence", 43.8, 11.3, {
        site: "https://www.comune.fi.it/",
        unis: [["University of Florence", "https://www.unifi.it/"]],
      }),
    ],
  ),
  country(
    "ch",
    "Switzerland",
    "CHF",
    "Matterhorn",
    {
      gov: ["The Federal Authorities", "https://www.admin.ch/gov/en/start.html"],
      visa: ["State Secretariat for Migration", "https://www.sem.admin.ch/"],
      study: ["swissuniversities", "https://www.swissuniversities.ch/en"],
      stats: ["Federal Statistical Office", "https://www.bfs.admin.ch/bfs/en/home.html"],
    },
    [
      city("Zurich", 47.4, 8.5, {
        site: "https://www.stadt-zuerich.ch/",
        unis: [
          ["ETH Zurich", "https://ethz.ch/en.html"],
          ["University of Zurich", "https://www.uzh.ch/en.html"],
        ],
      }),
      city("Geneva", 46.2, 6.1, {
        site: "https://www.geneve.ch/",
        unis: [["University of Geneva", "https://www.unige.ch/"]],
      }),
      city("Lausanne", 46.5, 6.6, {
        shot: "File:Ouchy et ses hôtels.jpg",
        site: "https://www.lausanne.ch/",
        unis: [
          ["EPFL", "https://www.epfl.ch/"],
          ["University of Lausanne", "https://www.unil.ch/"],
        ],
      }),
      city("Basel", 47.6, 7.6, {
        shot: "Basel Münster Rhine skyline",
        site: "https://www.bs.ch/",
        unis: [["University of Basel", "https://www.unibas.ch/en.html"]],
      }),
    ],
  ),
  country(
    "at",
    "Austria",
    "EUR",
    "Hallstatt",
    {
      gov: ["Austria's official portal", "https://www.oesterreich.gv.at/en"],
      visa: ["Migration.gv.at", "https://www.migration.gv.at/en/"],
      study: ["Study in Austria (OeAD)", "https://studyinaustria.at/en/"],
      stats: ["Statistics Austria", "https://www.statistik.at/en"],
    },
    [
      city("Vienna", 48.2, 16.4, {
        site: "https://www.wien.gv.at/",
        unis: [
          ["University of Vienna", "https://www.univie.ac.at/en/"],
          ["TU Wien", "https://www.tuwien.at/en/"],
          ["WU Vienna", "https://www.wu.ac.at/en/"],
        ],
      }),
      city("Graz", 47.1, 15.4, {
        site: "https://www.graz.at/",
        unis: [
          ["University of Graz", "https://www.uni-graz.at/en/"],
          ["Graz University of Technology", "https://www.tugraz.at/en/"],
        ],
      }),
    ],
  ),
  country(
    "be",
    "Belgium",
    "EUR",
    "Grand-Place",
    {
      gov: ["Belgium.be", "https://www.belgium.be/en"],
      visa: ["Immigration Office", "https://dofi.ibz.be/en"],
      study: ["Study in Belgium", "https://www.studyinbelgium.be/"],
      stats: ["Statbel", "https://statbel.fgov.be/en"],
    },
    [
      city("Brussels", 50.8, 4.4, {
        site: "https://www.brussels.be/",
        unis: [
          ["Université libre de Bruxelles", "https://www.ulb.be/en/"],
          ["Vrije Universiteit Brussel", "https://www.vub.be/en"],
        ],
      }),
      city("Leuven", 50.9, 4.7, {
        shot: "Leuven Town Hall Grote Markt",
        site: "https://www.leuven.be/",
        unis: [["KU Leuven", "https://www.kuleuven.be/english/"]],
      }),
      city("Ghent", 51.1, 3.7, {
        site: "https://stad.gent/en",
        unis: [["Ghent University", "https://www.ugent.be/en"]],
      }),
      city("Antwerp", 51.2, 4.4, {
        site: "https://www.antwerpen.be/",
        unis: [["University of Antwerp", "https://www.uantwerpen.be/en/"]],
      }),
    ],
  ),
  country(
    "lu",
    "Luxembourg",
    "EUR",
    "File:Luxembourg - Blick auf den Kirchberg.JPG",
    {
      gov: ["Government of Luxembourg", "https://gouvernement.lu/en.html"],
      visa: ["Immigration (Guichet.lu)", "https://guichet.public.lu/en/citoyens/immigration.html"],
      stats: ["STATEC", "https://statistiques.public.lu/en.html"],
    },
    [
      city("Luxembourg City", 49.6, 6.1, {
        site: "https://www.vdl.lu/en",
        unis: [["University of Luxembourg", "https://www.uni.lu/en/"]],
      }),
    ],
  ),
  country(
    "se",
    "Sweden",
    "SEK",
    "File:Stockholms stadshus February 2026 06.jpg",
    {
      gov: ["Government Offices of Sweden", "https://www.government.se/"],
      visa: ["Swedish Migration Agency", "https://www.migrationsverket.se/en/"],
      study: ["Study in Sweden (Swedish Institute)", "https://studyinsweden.se/"],
      stats: ["Statistics Sweden", "https://www.scb.se/en/"],
    },
    [
      city("Stockholm", 59.3, 18.1, {
        site: "https://start.stockholm/",
        unis: [
          ["KTH Royal Institute of Technology", "https://www.kth.se/en"],
          ["Stockholm University", "https://www.su.se/english/"],
          ["Karolinska Institutet", "https://ki.se/en"],
        ],
      }),
      city("Gothenburg", 57.7, 12.0, {
        site: "https://goteborg.se/",
        unis: [
          ["Chalmers University of Technology", "https://www.chalmers.se/en/"],
          ["University of Gothenburg", "https://www.gu.se/en"],
        ],
      }),
      city("Lund", 55.7, 13.2, {
        site: "https://lund.se/",
        unis: [["Lund University", "https://www.lunduniversity.lu.se/"]],
      }),
      city("Uppsala", 59.9, 17.6, {
        site: "https://www.uppsala.se/",
        unis: [["Uppsala University", "https://www.uu.se/en"]],
      }),
    ],
  ),
  country(
    "no",
    "Norway",
    "NOK",
    "Geirangerfjord",
    {
      gov: ["Government of Norway", "https://www.regjeringen.no/en/"],
      visa: ["Norwegian Directorate of Immigration (UDI)", "https://www.udi.no/en/"],
      study: ["Study in Norway", "https://www.studyinnorway.no/"],
      stats: ["Statistics Norway", "https://www.ssb.no/en"],
    },
    [
      city("Oslo", 59.9, 10.8, {
        site: "https://www.oslo.kommune.no/",
        unis: [
          ["University of Oslo", "https://www.uio.no/english/"],
          ["BI Norwegian Business School", "https://www.bi.no/en/"],
        ],
      }),
      city("Bergen", 60.4, 5.3, {
        shot: "Bergen Bryggen Norway",
        site: "https://www.bergen.kommune.no/",
        unis: [["University of Bergen", "https://www.uib.no/en"]],
      }),
      city("Trondheim", 63.4, 10.4, {
        shot: "File:Nidelva river with old storehouses on both shores and the Old Town bridge in the background, Trondheim, Norway (PPL1-Corrected) julesvernex2.jpg",
        site: "https://www.trondheim.kommune.no/",
        unis: [["NTNU", "https://www.ntnu.edu/"]],
      }),
    ],
  ),
  country(
    "dk",
    "Denmark",
    "DKK",
    "Møns Klint",
    {
      gov: ["Denmark.dk", "https://www.denmark.dk/"],
      visa: ["New to Denmark", "https://www.nyidanmark.dk/en-GB"],
      study: ["Study in Denmark", "https://studyindenmark.dk/"],
      stats: ["Statistics Denmark", "https://www.dst.dk/en"],
    },
    [
      city("Copenhagen", 55.7, 12.6, {
        site: "https://www.kk.dk/",
        unis: [
          ["University of Copenhagen", "https://www.ku.dk/english/"],
          ["Technical University of Denmark", "https://www.dtu.dk/english"],
          ["Copenhagen Business School", "https://www.cbs.dk/en"],
        ],
      }),
      city("Aarhus", 56.2, 10.2, {
        site: "https://www.aarhus.dk/",
        unis: [["Aarhus University", "https://international.au.dk/"]],
      }),
    ],
  ),
  country(
    "fi",
    "Finland",
    "EUR",
    "Olavinlinna",
    {
      gov: ["Finnish Government", "https://valtioneuvosto.fi/en/"],
      visa: ["Finnish Immigration Service (Migri)", "https://migri.fi/en/"],
      study: ["Study in Finland", "https://www.studyinfinland.fi/"],
      stats: ["Statistics Finland", "https://stat.fi/en"],
    },
    [
      city("Helsinki", 60.2, 24.9, {
        site: "https://www.hel.fi/en",
        unis: [
          ["University of Helsinki", "https://www.helsinki.fi/en"],
          ["Aalto University", "https://www.aalto.fi/en"],
        ],
      }),
      city("Tampere", 61.5, 23.8, {
        shot: "Tampere Finlayson Tammerkoski",
        site: "https://www.tampere.fi/en",
        unis: [["Tampere University", "https://www.tuni.fi/en"]],
      }),
      city("Turku", 60.5, 22.3, {
        shot: "Turku Castle Aura river",
        site: "https://www.turku.fi/en",
        unis: [["University of Turku", "https://www.utu.fi/en"]],
      }),
    ],
  ),
  country(
    "pl",
    "Poland",
    "PLN",
    "File:Wawel - Castle from Sandomierz Tower.jpg",
    {
      gov: ["Government of Poland", "https://www.gov.pl/web/government"],
      visa: ["Office for Foreigners", "https://www.gov.pl/web/udsc-en"],
      study: ["Study in Poland (NAWA)", "https://study.gov.pl/"],
      stats: ["Statistics Poland", "https://stat.gov.pl/en/"],
    },
    [
      city("Warsaw", 52.2, 21.0, {
        site: "https://um.warszawa.pl/",
        unis: [
          ["University of Warsaw", "https://www.uw.edu.pl/"],
          ["Warsaw University of Technology", "https://www.pw.edu.pl/"],
        ],
      }),
      city("Kraków", 50.1, 19.9, {
        site: "https://www.krakow.pl/",
        unis: [
          ["Jagiellonian University", "https://en.uj.edu.pl/"],
          ["AGH University of Krakow", "https://www.agh.edu.pl/en"],
        ],
      }),
      city("Wrocław", 51.1, 17.0, {
        site: "https://www.wroclaw.pl/",
        unis: [["Wrocław University of Science and Technology", "https://pwr.edu.pl/en/"]],
      }),
      city("Gdańsk", 54.4, 18.6, {
        site: "https://www.gdansk.pl/",
        unis: [["Gdańsk University of Technology", "https://pg.edu.pl/"]],
      }),
    ],
  ),
  country(
    "cz",
    "Czechia",
    "CZK",
    "Český Krumlov",
    {
      gov: ["Government of the Czech Republic", "https://www.gov.cz/en/"],
      visa: ["Ministry of the Interior", "https://www.mvcr.cz/mvcren/"],
      study: ["Study in Czechia", "https://studyin.gov.cz/"],
      stats: ["Czech Statistical Office", "https://csu.gov.cz/home"],
    },
    [
      city("Prague", 50.1, 14.4, {
        site: "https://www.praha.eu/",
        unis: [
          ["Charles University", "https://cuni.cz/UKEN-1.html"],
          ["Czech Technical University", "https://www.cvut.cz/en"],
        ],
      }),
      city("Brno", 49.2, 16.6, {
        site: "https://www.brno.cz/",
        unis: [
          ["Masaryk University", "https://www.muni.cz/en"],
          ["Brno University of Technology", "https://www.vut.cz/en/"],
        ],
      }),
    ],
  ),
  country(
    "hu",
    "Hungary",
    "HUF",
    "Hungarian Parliament Building",
    {
      gov: ["Government of Hungary", "https://kormany.hu/en"],
      visa: ["Consular Service of Hungary", "https://konzinfo.mfa.gov.hu/en"],
      study: ["Study in Hungary", "https://studyinhungary.hu/"],
      stats: ["Hungarian Central Statistical Office", "https://www.ksh.hu/?lang=en"],
    },
    [
      city("Budapest", 47.5, 19.1, {
        site: "https://budapest.hu/",
        unis: [
          ["Eötvös Loránd University", "https://www.elte.hu/en/"],
          ["Budapest University of Technology and Economics", "https://www.bme.hu/?language=en"],
          ["Corvinus University of Budapest", "https://www.uni-corvinus.hu/?lang=en"],
          ["Semmelweis University", "https://semmelweis.hu/english/"],
        ],
      }),
    ],
  ),
  country(
    "ro",
    "Romania",
    "RON",
    "Bran Castle",
    {
      gov: ["Government of Romania", "https://gov.ro/en"],
      visa: ["General Inspectorate for Immigration", "https://igi.mai.gov.ro/en/"],
      stats: ["National Institute of Statistics", "https://insse.ro/cms/en"],
    },
    [
      city("Bucharest", 44.4, 26.1, {
        site: "https://www.pmb.ro/",
        unis: [
          ["University of Bucharest", "https://unibuc.ro/?lang=en"],
          ["Carol Davila University of Medicine", "https://umfcd.ro/"],
        ],
      }),
      city("Cluj-Napoca", 46.8, 23.6, {
        site: "https://www.clujnapoca.ro/",
        unis: [["Babeș-Bolyai University", "https://www.ubbcluj.ro/en/"]],
      }),
    ],
  ),
  country(
    "gr",
    "Greece",
    "EUR",
    "Oia, Santorini",
    {
      gov: ["gov.gr", "https://www.gov.gr/en"],
      visa: ["Ministry of Foreign Affairs", "https://www.mfa.gr/en/"],
      study: ["Study in Greece", "https://studyingreece.edu.gr/"],
      stats: ["Hellenic Statistical Authority", "https://www.statistics.gr/en/home"],
    },
    [
      city("Athens", 38.0, 23.7, {
        site: "https://www.cityofathens.gr/en/",
        unis: [
          ["National and Kapodistrian University of Athens", "https://en.uoa.gr/"],
          ["National Technical University of Athens", "https://www.ntua.gr/en/"],
        ],
      }),
      city("Thessaloniki", 40.6, 22.9, {
        site: "https://thessaloniki.gr/",
        unis: [["Aristotle University of Thessaloniki", "https://www.auth.gr/en/"]],
      }),
    ],
  ),
  country(
    "lt",
    "Lithuania",
    "EUR",
    "Trakai Island Castle",
    {
      gov: ["Government of Lithuania", "https://lrv.lt/en/"],
      visa: ["Migration Department", "https://www.migracija.lt/"],
      study: ["Study in Lithuania", "https://www.studyinlithuania.lt/"],
      stats: ["Statistics Lithuania", "https://osp.stat.gov.lt/"],
    },
    [
      city("Vilnius", 54.7, 25.3, {
        site: "https://vilnius.lt/en/",
        unis: [["Vilnius University", "https://www.vu.lt/en/"]],
      }),
    ],
  ),
  country(
    "lv",
    "Latvia",
    "EUR",
    "Riga Cathedral",
    {
      gov: ["Cabinet of Ministers", "https://www.mk.gov.lv/en"],
      visa: ["Office of Citizenship and Migration Affairs", "https://www.pmlp.gov.lv/en"],
      study: ["Study in Latvia", "https://studyinlatvia.lv/"],
      stats: ["Central Statistical Bureau", "https://stat.gov.lv/en"],
    },
    [
      city("Riga", 56.9, 24.1, {
        site: "https://www.riga.lv/en",
        unis: [
          ["University of Latvia", "https://www.lu.lv/en/"],
          ["Riga Technical University", "https://www.rtu.lv/en"],
          ["Rīga Stradiņš University", "https://www.rsu.lv/en"],
        ],
      }),
    ],
  ),
  country(
    "ee",
    "Estonia",
    "EUR",
    "File:Vanalinn Patkuli platvormilt 2013.jpg",
    {
      gov: ["Government of Estonia", "https://valitsus.ee/en"],
      visa: ["Police and Border Guard Board", "https://www.politsei.ee/en"],
      study: ["Study in Estonia", "https://www.studyinestonia.ee/"],
      stats: ["Statistics Estonia", "https://www.stat.ee/en"],
    },
    [
      city("Tallinn", 59.4, 24.7, {
        shot: "File:Tallinna vanalinn päikesetõusu ajal.jpg",
        site: "https://www.tallinn.ee/en",
        unis: [
          ["Tallinn University of Technology", "https://taltech.ee/en"],
          ["Tallinn University", "https://www.tlu.ee/en"],
        ],
      }),
      city("Tartu", 58.4, 26.7, {
        site: "https://www.tartu.ee/en",
        unis: [["University of Tartu", "https://ut.ee/en"]],
      }),
    ],
  ),
  country(
    "mt",
    "Malta",
    "EUR",
    "Blue Lagoon, Comino",
    {
      gov: ["Government of Malta", "https://www.gov.mt/en/"],
      visa: ["Identità Malta", "https://identita.gov.mt/"],
      stats: ["National Statistics Office", "https://nso.gov.mt/"],
    },
    [
      city("Valletta", 35.9, 14.5, {
        unis: [["University of Malta", "https://www.um.edu.mt/"]],
      }),
    ],
  ),
  country(
    "cy",
    "Cyprus",
    "EUR",
    "Kourion",
    {
      gov: ["Government of Cyprus", "https://www.gov.cy/en/"],
      visa: [
        "EU Immigration Portal: student in Cyprus",
        "https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-cyprus_en",
      ],
      stats: ["Statistical Service of Cyprus", "https://www.cystat.gov.cy/en"],
    },
    [
      city("Nicosia", 35.2, 33.4, {
        unis: [
          ["University of Cyprus", "https://www.ucy.ac.cy/en/"],
          ["University of Nicosia", "https://www.unic.ac.cy/"],
        ],
      }),
      city("Limassol", 34.7, 33.0, {
        unis: [["Cyprus University of Technology", "https://www.cut.ac.cy/"]],
      }),
    ],
  ),
  country(
    "hr",
    "Croatia",
    "EUR",
    "Walls of Dubrovnik",
    {
      gov: ["Government of Croatia", "https://vlada.gov.hr/en"],
      visa: ["Ministry of the Interior", "https://mup.gov.hr/"],
      stats: ["Croatian Bureau of Statistics", "https://podaci.dzs.hr/en/"],
    },
    [
      city("Zagreb", 45.8, 16.0, {
        site: "https://www.zagreb.hr/en",
        unis: [["University of Zagreb", "https://www.unizg.hr/homepage/"]],
      }),
    ],
  ),
];
