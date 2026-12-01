import { z } from "zod";
import type { PlanPhase } from "../tasks/types.js";

export const JourneyPhaseSchema = z.enum(["PRE_ARRIVAL", "ARRIVAL_DAY", "FIRST_WEEK", "SETTLING"]);
export type JourneyPhase = z.infer<typeof JourneyPhaseSchema>;

export interface JourneyPhaseState {
  readonly phase: JourneyPhase;
  /** The plan phase the dashboard and plan screen open on. */
  readonly focusPlanPhase: PlanPhase;
  /** Points added by PhaseRelevanceSpec for a task in each plan phase. */
  relevance(taskPhase: PlanPhase): number;
  /** i18n key suffix for the hero line, e.g. "preArrival". */
  readonly heroKey: "preArrival" | "arrivalDay" | "firstWeek" | "settling";
}

function makeState(
  phase: JourneyPhase,
  focusPlanPhase: PlanPhase,
  heroKey: JourneyPhaseState["heroKey"],
  points: Record<PlanPhase, number>,
): JourneyPhaseState {
  return Object.freeze({
    phase,
    focusPlanPhase,
    heroKey,
    relevance: (taskPhase: PlanPhase): number => points[taskPhase],
  });
}

const PRE_ARRIVAL = makeState("PRE_ARRIVAL", "BEFORE_ARRIVAL", "preArrival", {
  BEFORE_ARRIVAL: 18,
  FIRST_24_HOURS: 6,
  FIRST_7_DAYS: 2,
  ONGOING: 0,
});
const ARRIVAL_DAY = makeState("ARRIVAL_DAY", "FIRST_24_HOURS", "arrivalDay", {
  BEFORE_ARRIVAL: 12,
  FIRST_24_HOURS: 18,
  FIRST_7_DAYS: 6,
  ONGOING: 0,
});
const FIRST_WEEK = makeState("FIRST_WEEK", "FIRST_7_DAYS", "firstWeek", {
  BEFORE_ARRIVAL: 8,
  FIRST_24_HOURS: 14,
  FIRST_7_DAYS: 18,
  ONGOING: 4,
});
const SETTLING = makeState("SETTLING", "ONGOING", "settling", {
  BEFORE_ARRIVAL: 4,
  FIRST_24_HOURS: 6,
  FIRST_7_DAYS: 10,
  ONGOING: 12,
});

/** days > 0 PreArrival; 0 ArrivalDay; -1..-7 FirstWeek; < -7 Settling. */
export function journeyPhaseFor(daysUntilArrival: number): JourneyPhaseState {
  if (daysUntilArrival > 0) return PRE_ARRIVAL;
  if (daysUntilArrival === 0) return ARRIVAL_DAY;
  if (daysUntilArrival >= -7) return FIRST_WEEK;
  return SETTLING;
}

/** 1–7 while the mover is in the themed first week, else null. Day 1 is the arrival date. */
export function currentDayIndex(daysUntilArrival: number): number | null {
  const day = 1 - daysUntilArrival;
  return day >= 1 && day <= 7 ? day : null;
}
