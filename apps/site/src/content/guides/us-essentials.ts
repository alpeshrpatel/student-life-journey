import type { GuideLink } from "./types.js";

/** Official government pages every international arrival in the US ends up needing. Links only. */
export const usEssentials: readonly GuideLink[] = [
  {
    label: "Study in the States (DHS)",
    url: "https://studyinthestates.dhs.gov",
    note: "Official US government site for international students.",
  },
  {
    label: "Social Security number and card (SSA)",
    url: "https://www.ssa.gov/number-card",
    note: "Official page on getting a number or card.",
  },
  {
    label: "I-94 arrival record (CBP)",
    url: "https://i94.cbp.dhs.gov",
    note: "Official page to look up or print your arrival record.",
  },
];

/** Work pages every international student in the US needs, whatever the city. */
export const usCareers: readonly GuideLink[] = [
  {
    label: "Working in the US as a student (DHS)",
    url: "https://studyinthestates.dhs.gov/students/work/working-in-the-united-states",
    note: "Official guide to on-campus work, CPT and OPT. Your school's DSO signs off first.",
  },
  {
    label: "H-1B Employer Data Hub (USCIS)",
    url: "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub",
    note: "Search which employers in this city have filed H-1B petitions, and how many.",
  },
];

/** Rules that hold in every US city. Each links to the federal page that sets it. */
export const usRules: readonly { title: string; body: string; url: string }[] = [
  {
    title: "Drinking age is 21",
    body: "Bars and shops check ID. Carry your passport or a state ID; a foreign licence may be refused.",
    url: "https://www.cdc.gov/alcohol/underage-drinking/minimum-legal-drinking-age.html",
  },
  {
    title: "Keep your immigration record clean",
    body: "Keep your address current with your school within 10 days of moving, and never work off campus without written approval.",
    url: "https://studyinthestates.dhs.gov/2014/02/changes-students-must-report-their-dsos",
  },
];
