import { scaleMinor, sumMinor } from "../money/money.js";

/** The editable one-off lines of the "cash you need before day 30" view. */
export const MOVE_IN_MONEY_LINES = [
  "flights",
  "firstWeekFood",
  "phoneAndSim",
  "transitPass",
  "bedding",
  "kitchenStarter",
] as const;
export type MoveInMoneyLine = (typeof MOVE_IN_MONEY_LINES)[number];

export type MoveInMoneyVerdict = "COMFORTABLE" | "TIGHT" | "SHORT" | "UNKNOWN";

export interface MoveInMoneyInput {
  /** Housing move-in cash from the calculator (read only here), minor units. */
  housingMinor: number;
  lines: Readonly<Record<MoveInMoneyLine, number>>;
  /** Extra cushion as a whole percent of everything else. */
  bufferPct: number;
  /** Cash the person has set aside, or null when they have not said. */
  availableMinor: number | null;
}

export interface MoveInMoney {
  subtotalMinor: number;
  bufferMinor: number;
  totalMinor: number;
  verdict: MoveInMoneyVerdict;
  /** Total minus what is available, when positive. */
  shortByMinor: number | null;
}

export const DEFAULT_BUFFER_PCT = 10;

/**
 * Cash needed before day 30: the housing move-in cash plus one-off lines plus a buffer.
 * Pure arithmetic with no advice; Comfortable covers the total, Tight is within 10% of it.
 */
export function moveInMoney(input: MoveInMoneyInput): MoveInMoney {
  const subtotalMinor = sumMinor([
    input.housingMinor,
    ...MOVE_IN_MONEY_LINES.map((k) => input.lines[k]),
  ]);
  const bufferMinor = scaleMinor(subtotalMinor, Math.max(0, Math.round(input.bufferPct)), 100);
  const totalMinor = subtotalMinor + bufferMinor;
  const { availableMinor } = input;
  let verdict: MoveInMoneyVerdict = "UNKNOWN";
  if (availableMinor !== null) {
    if (availableMinor >= totalMinor) verdict = "COMFORTABLE";
    else if (availableMinor * 100 >= totalMinor * 90) verdict = "TIGHT";
    else verdict = "SHORT";
  }
  const short = availableMinor !== null && availableMinor < totalMinor;
  return {
    subtotalMinor,
    bufferMinor,
    totalMinor,
    verdict,
    shortByMinor: short ? totalMinor - availableMinor : null,
  };
}
