import { city, country } from "./types.ts";

/** Asia, including Turkey and the Gulf. See europe.ts for what `view`, `wiki` and `shot` mean. */
export const asia = [
  country(
    "in",
    "India",
    "INR",
    "Taj Mahal",
    {
      gov: ["National Portal of India", "https://www.india.gov.in/"],
      visa: ["Indian Visa Online", "https://indianvisaonline.gov.in/"],
      study: ["Study in India", "https://studyinindia.gov.in/"],
      stats: ["Ministry of Statistics (MoSPI)", "https://mospi.gov.in/"],
    },
    [
      city("Delhi", 28.6, 77.2, {
        shot: "File:India Gate, New Delhi from West.jpg",
        wiki: "Delhi",
        site: "https://delhi.gov.in/",
        unis: [
          ["University of Delhi", "https://www.du.ac.in/"],
          ["IIT Delhi", "https://home.iitd.ac.in/"],
          ["Jawaharlal Nehru University", "https://www.jnu.ac.in/"],
        ],
      }),
      city("Mumbai", 19.1, 72.9, {
        labelLeft: true,
        site: "https://portal.mcgm.gov.in/",
        unis: [
          ["IIT Bombay", "https://www.iitb.ac.in/"],
          ["University of Mumbai", "https://mu.ac.in/"],
        ],
      }),
      city("Pune", 18.5, 73.9, {
        shot: "File:Shanwar Wada Delhi darwaza.jpg",
        site: "https://pmc.gov.in/en",
        unis: [["Savitribai Phule Pune University", "https://www.unipune.ac.in/"]],
      }),
      city("Bengaluru", 13.0, 77.6, {
        site: "https://bbmp.gov.in/",
        unis: [
          ["Indian Institute of Science", "https://iisc.ac.in/"],
          ["Christ University", "https://christuniversity.in/"],
        ],
      }),
      city("Hyderabad", 17.4, 78.5, {
        wiki: "Hyderabad",
        site: "https://www.ghmc.gov.in/",
        unis: [
          ["IIIT Hyderabad", "https://www.iiit.ac.in/"],
          ["University of Hyderabad", "https://uohyd.ac.in/"],
        ],
      }),
      city("Chennai", 13.1, 80.3, {
        site: "https://chennaicorporation.gov.in/",
        unis: [
          ["IIT Madras", "https://www.iitm.ac.in/"],
          ["Anna University", "https://www.annauniv.edu/"],
        ],
      }),
      city("Kolkata", 22.6, 88.4, {
        site: "https://www.kmcgov.in/",
        unis: [["University of Calcutta", "https://www.caluniv.ac.in/"]],
      }),
      city("Ahmedabad", 23.0, 72.6, {
        site: "https://ahmedabadcity.gov.in/",
        unis: [
          ["IIM Ahmedabad", "https://www.iima.ac.in/"],
          ["Gujarat University", "https://www.gujaratuniversity.ac.in/"],
        ],
      }),
    ],
  ),
  country(
    "ae",
    "United Arab Emirates",
    "AED",
    "File:Madinat Jumeirah-Dubai3303.JPG",
    {
      gov: ["The UAE Government portal", "https://u.ae/en"],
      visa: [
        "Federal Authority for Identity, Citizenship, Customs & Port Security",
        "https://icp.gov.ae/en/",
      ],
      stats: ["Federal Competitiveness and Statistics Centre", "https://fcsc.gov.ae/"],
    },
    [
      city("Dubai", 25.2, 55.3, {
        site: "https://www.dubai.ae/en",
        unis: [
          ["American University in Dubai", "https://www.aud.edu/"],
          ["BITS Pilani Dubai Campus", "https://www.bits-dubai.ac.ae/"],
          ["Heriot-Watt University Dubai", "https://www.hw.ac.uk/dubai"],
        ],
      }),
      city("Abu Dhabi", 24.5, 54.4, {
        labelLeft: true,
        site: "https://www.tamm.abudhabi/",
        unis: [
          ["NYU Abu Dhabi", "https://nyuad.nyu.edu/"],
          ["Khalifa University", "https://www.ku.ac.ae/"],
          ["MBZUAI", "https://mbzuai.ac.ae/"],
        ],
      }),
      city("Sharjah", 25.3, 55.4, {
        site: "https://www.sharjah.ae/",
        unis: [
          ["University of Sharjah", "https://www.sharjah.ac.ae/"],
          ["American University of Sharjah", "https://www.aus.edu/"],
        ],
      }),
    ],
  ),
  country(
    "tr",
    "Turkey",
    "TRY",
    "Cappadocia",
    {
      gov: ["e-Devlet (Türkiye Portal)", "https://www.turkiye.gov.tr/"],
      visa: ["Turkey e-Visa", "https://www.evisa.gov.tr/en/"],
      study: ["Türkiye Scholarships", "https://turkiyeburslari.gov.tr/"],
      stats: ["Turkish Statistical Institute", "https://www.tuik.gov.tr/"],
    },
    [
      city("Istanbul", 41.0, 29.0, {
        labelLeft: true,
        site: "https://www.ibb.istanbul/en",
        unis: [
          ["Boğaziçi University", "https://bogazici.edu.tr/"],
          ["Istanbul Technical University", "https://www.itu.edu.tr/"],
          ["Koç University", "https://www.ku.edu.tr/en/"],
        ],
      }),
      city("Ankara", 39.9, 32.9, {
        site: "https://www.ankara.bel.tr/",
        unis: [
          ["Middle East Technical University", "https://www.metu.edu.tr/"],
          ["Bilkent University", "https://w3.bilkent.edu.tr/bilkent/"],
        ],
      }),
      city("Izmir", 38.4, 27.1, {
        shot: "File:Izmir Clock Tower (October 2018).jpg",
        wiki: "İzmir",
        site: "https://www.izmir.bel.tr/",
        unis: [
          ["Ege University", "https://www.ege.edu.tr/"],
          ["İzmir Institute of Technology", "https://www.iyte.edu.tr/en"],
        ],
      }),
      city("Antalya", 36.9, 30.7, {
        site: "https://www.antalya.bel.tr/",
        unis: [["Akdeniz University", "https://www.akdeniz.edu.tr/en"]],
      }),
    ],
  ),
  country(
    "sg",
    "Singapore",
    "SGD",
    "Gardens by the Bay",
    {
      gov: ["Government of Singapore", "https://www.gov.sg/"],
      visa: ["Immigration & Checkpoints Authority", "https://www.ica.gov.sg/"],
      stats: ["Singapore Department of Statistics", "https://www.singstat.gov.sg/"],
    },
    [
      city("Singapore", 1.4, 103.8, {
        id: "singapore-city",
        wiki: "Singapore",
        shot: "Marina Bay Singapore skyline",
        unis: [
          ["National University of Singapore", "https://nus.edu.sg/"],
          ["Nanyang Technological University", "https://www.ntu.edu.sg/"],
          ["Singapore Management University", "https://www.smu.edu.sg/"],
          ["SUTD", "https://www.sutd.edu.sg/"],
        ],
      }),
    ],
  ),
  country(
    "jp",
    "Japan",
    "JPY",
    "Chureito Pagoda",
    {
      gov: ["Japan.go.jp", "https://www.japan.go.jp/"],
      visa: ["Immigration Services Agency of Japan", "https://www.moj.go.jp/isa/index.html"],
      study: ["Study in Japan (JASSO)", "https://www.studyinjapan.go.jp/en/"],
      stats: ["Statistics Bureau of Japan", "https://www.stat.go.jp/english/"],
    },
    [
      city("Tokyo", 35.7, 139.7, {
        site: "https://www.metro.tokyo.lg.jp/english/",
        unis: [
          ["University of Tokyo", "https://www.u-tokyo.ac.jp/en/"],
          ["Waseda University", "https://www.waseda.jp/top/en"],
          ["Keio University", "https://www.keio.ac.jp/en/"],
        ],
      }),
      city("Osaka", 34.7, 135.5, {
        site: "https://www.city.osaka.lg.jp/",
        unis: [["Osaka University", "https://www.osaka-u.ac.jp/en"]],
      }),
      city("Kyoto", 35.0, 135.8, {
        site: "https://www.city.kyoto.lg.jp/",
        unis: [["Kyoto University", "https://www.kyoto-u.ac.jp/en"]],
      }),
      city("Fukuoka", 33.6, 130.4, {
        site: "https://www.city.fukuoka.lg.jp/",
        unis: [["Kyushu University", "https://www.kyushu-u.ac.jp/en/"]],
      }),
      city("Nagoya", 35.2, 136.9, {
        site: "https://www.city.nagoya.jp/",
        unis: [["Nagoya University", "https://www.nagoya-u.ac.jp/"]],
      }),
    ],
  ),
  country(
    "kr",
    "South Korea",
    "KRW",
    "Gyeongbokgung",
    {
      gov: ["Korea.net", "https://www.korea.net/"],
      visa: ["HiKorea", "https://www.hikorea.go.kr/"],
      study: ["Study in Korea", "https://www.studyinkorea.go.kr/en/main.do"],
      stats: ["Statistics Korea (KOSTAT)", "https://kostat.go.kr/ansk/"],
    },
    [
      city("Seoul", 37.6, 127.0, {
        site: "https://english.seoul.go.kr/",
        unis: [
          ["Seoul National University", "https://en.snu.ac.kr/"],
          ["Yonsei University", "https://www.yonsei.ac.kr/"],
          ["Korea University", "https://www.korea.edu/"],
        ],
      }),
      city("Busan", 35.2, 129.1, {
        site: "https://www.busan.go.kr/",
        unis: [["Pusan National University", "https://www.pusan.ac.kr/eng/Main.do"]],
      }),
    ],
  ),
  country(
    "cn",
    "China",
    "CNY",
    "Great Wall of China",
    {
      gov: ["Government of China", "https://english.www.gov.cn/"],
      visa: ["National Immigration Administration", "https://en.nia.gov.cn/"],
      study: ["Study in China (CSC)", "https://www.campuschina.org/"],
      stats: ["National Bureau of Statistics", "https://www.stats.gov.cn/english/"],
    },
    [
      city("Beijing", 39.9, 116.4, {
        unis: [
          ["Tsinghua University", "https://www.tsinghua.edu.cn/en/"],
          ["Peking University", "https://english.pku.edu.cn/"],
        ],
      }),
      city("Shanghai", 31.2, 121.5, {
        unis: [
          ["Fudan University", "https://www.fudan.edu.cn/en/"],
          ["Shanghai Jiao Tong University", "https://en.sjtu.edu.cn/"],
        ],
      }),
      city("Shenzhen", 22.5, 114.1, {
        unis: [["Southern University of Science and Technology", "https://www.sustech.edu.cn/en/"]],
      }),
      city("Guangzhou", 23.1, 113.3, {
        unis: [["Sun Yat-sen University", "https://www.sysu.edu.cn/sysuen/"]],
      }),
      city("Hangzhou", 30.3, 120.2, {
        unis: [["Zhejiang University", "https://www.zju.edu.cn/english/"]],
      }),
    ],
  ),
  country(
    "hk",
    "Hong Kong",
    "HKD",
    "Victoria Harbour",
    {
      gov: ["GovHK", "https://www.gov.hk/en/"],
      visa: ["Immigration Department", "https://www.immd.gov.hk/eng/index.html"],
      study: ["Study in Hong Kong", "https://www.studyinhongkong.edu.hk/"],
      stats: ["Census and Statistics Department", "https://www.censtatd.gov.hk/en/"],
    },
    [
      city("Hong Kong", 22.3, 114.2, {
        id: "hong-kong-city",
        wiki: "Hong Kong",
        shot: "Hong Kong skyline Victoria Peak",
        unis: [
          ["University of Hong Kong", "https://www.hku.hk/"],
          ["HKUST", "https://hkust.edu.hk/"],
          ["Chinese University of Hong Kong", "https://www.cuhk.edu.hk/english/index.html"],
        ],
      }),
    ],
  ),
  country(
    "my",
    "Malaysia",
    "MYR",
    "File:St. John's Peak Mount Kinabalu 4.jpg",
    {
      gov: ["Malaysia Government Portal", "https://www.malaysia.gov.my/"],
      visa: ["Immigration Department of Malaysia", "https://www.imi.gov.my/"],
      study: ["Education Malaysia Global Services", "https://educationmalaysia.gov.my/"],
      stats: ["Department of Statistics Malaysia", "https://www.dosm.gov.my/"],
    },
    [
      city("Kuala Lumpur", 3.1, 101.7, {
        shot: "File:The Twins SE Asia 2019 (49171985716).jpg",
        site: "https://www.dbkl.gov.my/en/",
        unis: [
          ["Universiti Malaya", "https://www.um.edu.my/"],
          ["Taylor's University", "https://university.taylors.edu.my/"],
        ],
      }),
      city("Penang", 5.4, 100.3, {
        shot: "File:Penang Malaysia Kek-Lok-Si-Temple-03.jpg",
        wiki: "George Town, Penang",
        site: "https://www.mbpp.gov.my/",
        unis: [["Universiti Sains Malaysia", "https://www.usm.my/"]],
      }),
    ],
  ),
  country(
    "th",
    "Thailand",
    "THB",
    "Wat Arun",
    {
      gov: ["Royal Thai Government", "https://www.thaigov.go.th/"],
      visa: ["Thai e-Visa", "https://www.thaievisa.go.th/"],
      stats: ["National Statistical Office", "https://www.nso.go.th/"],
    },
    [
      city("Bangkok", 13.8, 100.5, {
        site: "https://www.bangkok.go.th/",
        unis: [
          ["Chulalongkorn University", "https://www.chula.ac.th/en/"],
          ["Mahidol University", "https://mahidol.ac.th/"],
          ["Asian Institute of Technology", "https://www.ait.ac.th/"],
        ],
      }),
      city("Chiang Mai", 18.8, 99.0, {
        site: "https://www.chiangmaicity.go.th/",
        unis: [["Chiang Mai University", "https://www.cmu.ac.th/"]],
      }),
    ],
  ),
  country(
    "vn",
    "Vietnam",
    "VND",
    "Ha Long Bay",
    {
      gov: ["Vietnam Government Portal", "https://vietnam.gov.vn/"],
      visa: ["Vietnam e-Visa", "https://evisa.gov.vn/"],
      stats: ["Statistics Office of Vietnam", "https://www.nso.gov.vn/en/homepage/"],
    },
    [
      city("Hanoi", 21.0, 105.8, {
        site: "https://hanoi.gov.vn/",
        unis: [
          ["Vietnam National University, Hanoi", "https://vnu.edu.vn/eng/"],
          ["Hanoi University of Science and Technology", "https://hust.edu.vn/en/"],
        ],
      }),
      city("Ho Chi Minh City", 10.8, 106.7, {
        site: "https://hochiminhcity.gov.vn/",
        unis: [
          ["Vietnam National University, Ho Chi Minh City", "https://vnuhcm.edu.vn/en"],
          ["RMIT University Vietnam", "https://www.rmit.edu.vn/"],
        ],
      }),
    ],
  ),
  country(
    "ph",
    "Philippines",
    "PHP",
    "File:Chocolate Hills overview.JPG",
    {
      gov: ["Gov.ph", "https://www.gov.ph/"],
      visa: ["Bureau of Immigration", "https://immigration.gov.ph/"],
      stats: ["Philippine Statistics Authority", "https://psa.gov.ph/"],
    },
    [
      city("Manila", 14.6, 121.0, {
        site: "https://manila.gov.ph/",
        unis: [
          ["University of the Philippines", "https://up.edu.ph/"],
          ["Ateneo de Manila University", "https://www.ateneo.edu/"],
          ["De La Salle University", "https://www.dlsu.edu.ph/"],
        ],
      }),
      city("Cebu City", 10.3, 123.9, {
        id: "cebu",
        site: "https://www.cebucity.gov.ph/",
        unis: [["University of San Carlos", "https://www.usc.edu.ph/"]],
      }),
    ],
  ),
  country(
    "id",
    "Indonesia",
    "IDR",
    "Borobudur",
    {
      gov: ["Indonesia.go.id", "https://indonesia.go.id/"],
      visa: ["Directorate General of Immigration", "https://www.imigrasi.go.id/"],
      stats: ["BPS-Statistics Indonesia", "https://www.bps.go.id/en"],
    },
    [
      city("Jakarta", -6.2, 106.8, {
        site: "https://jakarta.go.id/",
        unis: [["University of Indonesia", "https://www.ui.ac.id/en/"]],
      }),
      city("Bandung", -6.9, 107.6, {
        site: "https://bandung.go.id/",
        unis: [["Bandung Institute of Technology", "https://www.itb.ac.id/"]],
      }),
      city("Denpasar", -8.7, 115.2, {
        site: "https://www.denpasarkota.go.id/",
        unis: [["Udayana University", "https://www.unud.ac.id/"]],
      }),
    ],
  ),
  country(
    "qa",
    "Qatar",
    "QAR",
    "Museum of Islamic Art, Doha",
    {
      gov: ["Hukoomi (Qatar Government)", "https://hukoomi.gov.qa/en"],
      visa: ["Ministry of Interior", "https://portal.moi.gov.qa/"],
      stats: ["National Planning Council", "https://www.npc.qa/en"],
    },
    [
      city("Doha", 25.3, 51.5, {
        unis: [
          ["Qatar University", "https://www.qu.edu.qa/"],
          ["Hamad Bin Khalifa University", "https://www.hbku.edu.qa/"],
        ],
      }),
    ],
  ),
  country(
    "sa",
    "Saudi Arabia",
    "SAR",
    "Al-Ula",
    {
      gov: ["Saudi National Portal", "https://www.my.gov.sa/"],
      visa: ["Ministry of Foreign Affairs (visa)", "https://visa.mofa.gov.sa/"],
      stats: ["General Authority for Statistics", "https://www.stats.gov.sa/en"],
    },
    [
      city("Riyadh", 24.7, 46.7, {
        unis: [["King Saud University", "https://ksu.edu.sa/en/"]],
      }),
      city("Jeddah", 21.5, 39.2, {
        shot: "File:Jeddah - 87654.jpg",
        unis: [
          ["King Abdulaziz University", "https://www.kau.edu.sa/"],
          ["KAUST", "https://www.kaust.edu.sa/"],
        ],
      }),
    ],
  ),
  country(
    "lk",
    "Sri Lanka",
    "LKR",
    "Sigiriya",
    {
      gov: ["Government of Sri Lanka", "https://www.gov.lk/"],
      visa: ["Department of Immigration and Emigration", "https://www.immigration.gov.lk/"],
      stats: ["Department of Census and Statistics", "https://www.statistics.gov.lk/"],
    },
    [
      city("Colombo", 6.9, 79.9, {
        unis: [
          ["University of Colombo", "https://cmb.ac.lk/"],
          ["University of Moratuwa", "https://uom.lk/"],
        ],
      }),
    ],
  ),
  country(
    "np",
    "Nepal",
    "NPR",
    "Mount Everest",
    {
      gov: ["Government of Nepal", "https://www.nepal.gov.np/"],
      visa: ["Department of Immigration", "https://nepalimmigration.gov.np/"],
      stats: ["National Statistics Office", "https://nsonepal.gov.np/"],
    },
    [
      city("Kathmandu", 27.7, 85.3, {
        site: "https://kathmandu.gov.np/",
        unis: [
          ["Tribhuvan University", "https://tu.edu.np/"],
          ["Kathmandu University", "https://ku.edu.np/"],
        ],
      }),
    ],
  ),
  country(
    "bd",
    "Bangladesh",
    "BDT",
    "Sundarbans",
    {
      gov: ["National Portal of Bangladesh", "https://bangladesh.gov.bd/"],
      visa: ["Department of Immigration and Passports", "https://www.dip.gov.bd/"],
      stats: ["Bangladesh Bureau of Statistics", "https://bbs.gov.bd/"],
    },
    [
      city("Dhaka", 23.8, 90.4, {
        unis: [
          ["University of Dhaka", "https://www.du.ac.bd/"],
          ["BUET", "https://www.buet.ac.bd/"],
        ],
      }),
    ],
  ),
  country(
    "kz",
    "Kazakhstan",
    "KZT",
    "Charyn Canyon",
    {
      gov: ["Government of Kazakhstan", "https://www.gov.kz/"],
      visa: [
        "Ministry of Foreign Affairs (e-visa)",
        "https://www.gov.kz/memleket/entities/mfa?lang=en",
      ],
      stats: ["Bureau of National Statistics", "https://stat.gov.kz/en/"],
    },
    [
      city("Almaty", 43.2, 76.9, {
        site: "https://www.gov.kz/memleket/entities/almaty?lang=en",
        unis: [["Al-Farabi Kazakh National University", "https://www.kaznu.kz/en"]],
      }),
      city("Astana", 51.2, 71.4, {
        unis: [["Nazarbayev University", "https://nu.edu.kz/"]],
      }),
    ],
  ),
  country(
    "uz",
    "Uzbekistan",
    "UZS",
    "Registan",
    {
      gov: ["Government of Uzbekistan", "https://gov.uz/en"],
      visa: ["Uzbekistan e-Visa", "https://e-visa.gov.uz/"],
      stats: ["Statistics Agency", "https://stat.uz/en"],
    },
    [
      city("Tashkent", 41.3, 69.2, {
        unis: [["Westminster International University in Tashkent", "https://www.wiut.uz/"]],
      }),
    ],
  ),
  country(
    "kg",
    "Kyrgyzstan",
    "KGS",
    "Issyk-Kul",
    {
      gov: ["Government of the Kyrgyz Republic", "https://www.gov.kg/en"],
      visa: ["Ministry of Foreign Affairs", "https://mfa.gov.kg/en"],
      stats: ["National Statistical Committee", "https://www.stat.kg/en/"],
    },
    [
      city("Bishkek", 42.9, 74.6, {
        unis: [["American University of Central Asia", "https://auca.kg/en/"]],
      }),
    ],
  ),
  country(
    "ge",
    "Georgia",
    "GEL",
    "Gergeti Trinity Church",
    {
      gov: ["Government of Georgia", "https://www.gov.ge/"],
      visa: [
        "Consular Department (Ministry of Foreign Affairs)",
        "https://www.geoconsul.gov.ge/en",
      ],
      stats: ["National Statistics Office of Georgia", "https://www.geostat.ge/en"],
    },
    [
      city("Tbilisi", 41.7, 44.8, {
        site: "https://tbilisi.gov.ge/",
        unis: [
          ["Tbilisi State University", "https://www.tsu.ge/en"],
          ["Tbilisi State Medical University", "https://www.tsmu.edu/"],
        ],
      }),
    ],
  ),
  country(
    "am",
    "Armenia",
    "AMD",
    "Khor Virap",
    {
      gov: ["Government of Armenia", "https://www.gov.am/en/"],
      visa: ["Ministry of Foreign Affairs (visas)", "https://www.mfa.am/en/visa/"],
      stats: ["Armenian Statistical Committee", "https://armstat.am/en/"],
    },
    [
      city("Yerevan", 40.2, 44.5, {
        site: "https://www.yerevan.am/en/",
        unis: [
          ["Yerevan State University", "https://www.ysu.am/?lang=en"],
          ["American University of Armenia", "https://www.aua.am/"],
        ],
      }),
    ],
  ),
];
