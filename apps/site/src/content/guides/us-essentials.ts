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
