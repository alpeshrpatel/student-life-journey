import type { Facts } from "../core/types";

/** Maps tool results (keyed by tool name) to the keys the deterministic reply templates read. */
export function fallbackFacts(facts: Facts, destination: string | null): Facts {
  const out: Facts = { ...facts };
  if (facts.getTopPriorities !== undefined) out.topPriorities = facts.getTopPriorities;
  if (facts.getOpenTasks !== undefined) out.openTasks = facts.getOpenTasks;
  const status = facts.getJourneyStatus;
  if (typeof status === "object" && status !== null) {
    const s = status as Record<string, unknown>;
    out.journey = { daysUntilArrival: s.daysUntilArrival };
    if (typeof s.destination === "string") out.destination = s.destination;
  }
  if (out.destination === undefined && destination !== null) out.destination = destination;
  return out;
}
