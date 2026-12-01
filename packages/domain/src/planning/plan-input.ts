import type { HousingStatus, IsoDate, TransportPref } from "../relocation/types.js";

/** What the baseline plan depends on (S-R1-009). */
export interface BaselinePlanInput {
  destination: string;
  arrivalDate: IsoDate;
  arrivalTime: string | null;
  housingStatus: HousingStatus;
  transportPrefs: readonly TransportPref[];
  locale: string;
}
