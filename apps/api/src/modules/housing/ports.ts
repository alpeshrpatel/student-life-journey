import type { HousingInputs, RiskKey, Verdict } from "@slj/domain";
import type { Profile } from "../identity/ports.js";
import type { RelocationProfile } from "../relocation/ports.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";

/** What is stored for one option. Totals and verdict are snapshots taken on save. */
export interface HousingOptionRecord {
  id: string;
  userId: string;
  label: string;
  inputs: HousingInputs;
  riskKeys: RiskKey[];
  inputSource: "MANUAL" | "PASTE";
  monthlyTotalMinor: number;
  moveInTotalMinor: number;
  verdict: Verdict;
  createdAt: number;
  updatedAt: number;
}

export type OptionScope = "none" | "active" | { id: string };

/** Everything a housing route needs, read in one database call. */
export interface HousingContext {
  relocation: RelocationProfile | null;
  preferences: Profile;
  options: HousingOptionRecord[];
}

export const MAX_ACTIVE_OPTIONS = 10;

export interface HousingOptionRepository {
  loadContext(userId: string, scope: OptionScope): Promise<HousingContext>;
  /** Inserts only while the user has fewer than `MAX_ACTIVE_OPTIONS` active options. */
  stageInsertWithinLimit(uow: UnitOfWork, record: HousingOptionRecord): void;
  stageUpdate(uow: UnitOfWork, record: HousingOptionRecord): void;
  stageArchive(uow: UnitOfWork, userId: string, id: string, now: number): void;
}
