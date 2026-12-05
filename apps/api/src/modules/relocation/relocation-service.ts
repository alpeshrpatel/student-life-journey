import type { Clock } from "@slj/domain";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import { OnboardingRequiredError, ValidationError } from "../../shared/errors.js";
import type { EventBus } from "../events/event-bus.js";
import type { PlanTrigger } from "../planning/ports.js";
import { PLAN_LOCALE, type PlanService } from "../planning/plan-service.js";
import type {
  OnboardingSnapshotReader,
  RelocationProfile,
  RelocationRepository,
  RelocationResult,
} from "./ports.js";

/** The fields a mover can change after onboarding (`PATCH /api/v1/relocation`). */
export interface RelocationPatch {
  origin?: string | undefined;
  destination?: string | undefined;
  arrivalDate?: RelocationProfile["arrivalDate"] | undefined;
  arrivalTime?: string | null | undefined;
  monthlyBudgetMinor?: number | null | undefined;
  housingStatus?: RelocationProfile["housingStatus"] | undefined;
  housingBudgetMinor?: number | null | undefined;
  transportPrefs?: RelocationProfile["transportPrefs"] | undefined;
  homeLabel?: string | null | undefined;
}

export interface RelocationServiceDeps {
  repo: RelocationRepository;
  snapshots: OnboardingSnapshotReader;
  plans: PlanService;
  events: EventBus;
  uow: () => UnitOfWork;
  clock: Clock;
}

type Field = keyof RelocationPatch;
const FIELDS: Field[] = [
  "origin",
  "destination",
  "arrivalDate",
  "arrivalTime",
  "monthlyBudgetMinor",
  "housingStatus",
  "housingBudgetMinor",
  "transportPrefs",
  "homeLabel",
];
/** Changes to these rebuild the plan; budgets only affect housing verdicts, computed on read. */
const PLAN_FIELDS: Field[] = [
  "destination",
  "arrivalDate",
  "arrivalTime",
  "housingStatus",
  "transportPrefs",
];

export class RelocationService {
  constructor(private readonly deps: RelocationServiceDeps) {}

  /**
   * Partial update. Two database calls: one read batch and one commit (none when nothing changes).
   * Only the caller's own profile is read or written.
   */
  async update(userId: string, patch: RelocationPatch): Promise<RelocationResult> {
    const { repo, snapshots, plans, events, clock } = this.deps;
    const snapshot = await snapshots.load(userId);
    const current = snapshot.profile;
    if (current === null) throw new OnboardingRequiredError();

    const merged: RelocationProfile = { ...current };
    for (const field of FIELDS) {
      const value = patch[field];
      if (value !== undefined) Object.assign(merged, { [field]: value });
    }
    merged.transportPrefs = [...new Set(merged.transportPrefs)];
    if (merged.housingStatus === "SECURED") merged.housingBudgetMinor = null;
    if (merged.housingStatus === "SEARCHING" && merged.housingBudgetMinor === null) {
      throw new ValidationError("Invalid request", {
        issues: [{ path: ["housingBudgetMinor"], message: "Required while searching" }],
      });
    }

    const changed = FIELDS.filter((f) => JSON.stringify(merged[f]) !== JSON.stringify(current[f]));
    if (changed.length === 0) return { profile: current, preferences: snapshot.preferences };

    if (changed.includes("destination")) {
      merged.destinationCountryCode = null;
      merged.destinationLat = null;
      merged.destinationLng = null;
      merged.destinationTz = null;
    }
    merged.updatedAt = clock.now();

    const uow = this.deps.uow();
    repo.stageUpsert(uow, merged);
    if (changed.includes("destination")) {
      plans.stageArchive(uow, {
        userId,
        profile: current,
        summary: snapshot.latestPlan?.summary ?? null,
        tasks: snapshot.tasks,
      });
    }
    if (changed.some((f) => PLAN_FIELDS.includes(f))) {
      const dateMoved = changed.includes("arrivalDate") || changed.includes("arrivalTime");
      const trigger: PlanTrigger = dateMoved
        ? "arrival_date_changed"
        : changed.includes("housingStatus")
          ? "housing_status_changed"
          : "profile_changed";
      await plans.stageBaseline(uow, {
        userId,
        profile: merged,
        locale: PLAN_LOCALE,
        trigger,
        existing: snapshot.tasks,
        latestVersion: snapshot.latestPlan?.version ?? 0,
        latestContextHash: snapshot.latestPlan?.contextHash ?? null,
      });
    }

    const coarse = new Set<"arrivalDate" | "housingStatus" | "other">();
    for (const f of changed) {
      if (f === "arrivalDate" || f === "arrivalTime") coarse.add("arrivalDate");
      else if (f === "housingStatus") coarse.add("housingStatus");
      else coarse.add("other");
    }
    events.publish(uow, { type: "RelocationChanged", userId, changed: [...coarse] });
    await uow.commit();
    return { profile: merged, preferences: snapshot.preferences };
  }
}
