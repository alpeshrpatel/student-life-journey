import {
  buildBaselinePlan,
  type BaselinePlanInput,
  type Clock,
  type IdGenerator,
  type NewTask,
  planContextKey,
  reconcilePlan,
  type Task,
} from "@slj/domain";
import { sha256Hex } from "../../shared/hash.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { EventBus } from "../events/event-bus.js";
import type { RelocationProfile } from "../relocation/ports.js";
import type { PlanRepository, PlanTrigger, TaskRepository } from "./ports.js";

/** Plan versions kept per user; older ones are pruned in the same batch. */
export const PLAN_VERSIONS_KEPT = 10;

export interface StageBaselineArgs {
  userId: string;
  profile: RelocationProfile;
  locale: string;
  trigger: PlanTrigger;
  existing: Task[];
  latestVersion: number;
  /** Hash of the latest plan's context; when equal to the new one, no plan row or event is written. */
  latestContextHash?: string | null;
}

export interface StageBaselineResult {
  version: number;
  contextHash: string;
  inserted: number;
  updated: number;
  dismissed: number;
}

export class PlanService {
  constructor(
    private readonly tasks: TaskRepository,
    private readonly plans: PlanRepository,
    private readonly events: EventBus,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  /**
   * Adds statements to `uow`: new plan row, task inserts/updates/dismissals from reconcilePlan,
   * pruning to 10 versions, and a PlanEnhancementRequested event. Does not commit.
   */
  async stageBaseline(uow: UnitOfWork, args: StageBaselineArgs): Promise<StageBaselineResult> {
    const { userId, profile } = args;
    const input: BaselinePlanInput = {
      destination: profile.destination,
      arrivalDate: profile.arrivalDate,
      arrivalTime: profile.arrivalTime,
      housingStatus: profile.housingStatus,
      transportPrefs: profile.transportPrefs,
      locale: args.locale,
    };
    const contextHash = await sha256Hex(planContextKey(input));
    const draft = buildBaselinePlan(input);
    const result = reconcilePlan(args.existing, draft);
    const now = this.clock.now();

    const fresh: NewTask[] = result.toInsert.map((d) => ({
      id: this.ids.next(),
      userId,
      title: d.title,
      reason: d.reason,
      priority: d.priority,
      phase: d.phase,
      dayIndex: d.dayIndex,
      category: d.category,
      status: "OPEN",
      source: "BASELINE",
      templateKey: d.templateKey,
      estimateMinutes: d.estimateMinutes,
      dueDate: d.dueDate,
      sortOrder: d.sortOrder,
      createdAt: now,
      updatedAt: now,
    }));
    this.tasks.insertMany(uow, fresh);
    for (const { id, patch } of result.toUpdate) this.tasks.update(uow, userId, id, patch, now);
    if (result.toDismiss.length > 0) this.tasks.dismissMany(uow, userId, result.toDismiss, now);

    const counts = {
      contextHash,
      inserted: fresh.length,
      updated: result.toUpdate.length,
      dismissed: result.toDismiss.length,
    };
    if (args.latestContextHash === contextHash) {
      return { version: args.latestVersion, ...counts };
    }

    const version = args.latestVersion + 1;
    this.plans.insert(uow, {
      id: this.ids.next(),
      userId,
      version,
      summary: draft.summary,
      generatedBy: "baseline",
      trigger: args.trigger,
      contextHash,
      createdAt: now,
    });
    this.plans.pruneOld(uow, userId, PLAN_VERSIONS_KEPT);
    this.events.publish(uow, {
      type: "PlanEnhancementRequested",
      userId,
      planVersion: version,
      contextHash,
    });
    return { version, ...counts };
  }
}
