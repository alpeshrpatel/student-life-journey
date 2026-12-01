import type { HousingStatus, IsoDate, TransportPref } from "../relocation/types.js";

export interface BaselinePlanInput {
  destination: string;
  arrivalDate: IsoDate;
  arrivalTime: string | null;
  housingStatus: HousingStatus;
  transportPrefs: readonly TransportPref[];
  locale: string;
}
