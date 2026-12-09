import {
  type GuideCountry,
  guideCountryOf,
  type MoveScope,
  moveScope,
  countryOf,
  visaPurposeFor,
  type VisaPurpose,
} from "@slj/domain";
import type { DashboardResponse } from "@slj/contracts";
import { useDashboard } from "../../lib/queries/use-dashboard.js";
import { useRelocation } from "../../lib/queries/use-relocation.js";

export interface MoveRoute {
  origin: string;
  destination: string;
  /** The destination's guide country, when Landed has visa, housing and rule content for it. */
  country: GuideCountry | null;
  /** ISO code of the origin country, when Landed can read it. */
  originCode: string | null;
  scope: MoveScope;
  /** The start-flow purpose as a visa route group; null shows every group. */
  purpose: VisaPurpose | null;
}

/** The mover's route and purpose, from data the app already loads. Null until the dashboard loads. */
export function useMoveRoute(): MoveRoute | null {
  return useRouteOf(useDashboard().data);
}

/**
 * The same route from dashboard data a screen already holds, so Home and Plan add no second
 * dashboard observer (a new observer refetches stale data on mount).
 */
export function useRouteOf(data: DashboardResponse | undefined): MoveRoute | null {
  const relocation = useRelocation();
  if (data === undefined) return null;
  return {
    origin: data.origin,
    destination: data.destination,
    country: guideCountryOf(data.destination),
    originCode: countryOf(data.origin),
    scope: moveScope(data.origin, data.destination),
    purpose: visaPurposeFor(relocation.data?.intake?.purpose),
  };
}
