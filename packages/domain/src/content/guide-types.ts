import type { IsoDate } from "../relocation/types.js";

/** A link to a source, with the host shown on its chip and the day a person last opened it. */
export interface SourceLink {
  label: string;
  host: string;
  url: string;
  /** Null until someone opened the link and saw that it still says what we claim. */
  checkedAt: IsoDate | null;
}
