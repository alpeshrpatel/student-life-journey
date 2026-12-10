import {
  buildBaselinePlan,
  type BaselinePlanInput,
  type Clock,
  currentDayIndex,
  daysUntilArrival,
  type IdGenerator,
  isLateArrival,
  type JourneyPhase,
  journeyPhaseFor,
  type NewTask,
  planContextKey,
  reconcilePlan,
  type Task,
} from "@slj/domain";
import { OnboardingRequiredError } from "../../shared/errors.js";
import { sha256Hex } from "../../shared/hash.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { EventBus } from "../events/event-bus.js";
import type {
  OnboardingSnapshot,
  OnboardingSnapshotReader,
  RelocationProfile,
} from "../relocation/ports.js";
import type { PastPlanRecord, PlanRepository, PlanTrigger, TaskRepository } from "./ports.js";

/** Plan versions kept per user; older ones are pruned in the same batch. */
export const PLAN_VERSIONS_KEPT = 10;
/** Locale of generated plan text until the user profile table exists (S-R1-022). */
/** Past plans kept per user. */
export const PAST_PLANS_KEPT = 5;
export const PLAN_LOCALE = "en";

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
  summary: string;
  inserted: number;
  updated: number;
  dismissed: number;
  /** `existing` with the staged changes applied plus the new tasks (what the DB holds after commit). */
  tasks: Task[];
}

/** What `GET /api/v1/plan` shows; the route maps it to `PlanResponse`. */
export interface PlanView {
  version: number;
  summary: string;
  generatedBy: string;
  /** Epoch milliseconds. */
  generatedAt: number;
  lateArrival: boolean;
  journeyPhase: JourneyPhase;
  currentDayIndex: number | null;
  /** Every status except DISMISSED, ordered by sortOrder then createdAt. */
  tasks: Task[];
}

export interface PlanServiceDeps {
  tasks: TaskRepository;
  plans: PlanRepository;
  snapshots: OnboardingSnapshotReader;
  events: EventBus;
  uow: () => UnitOfWork;
  clock: Clock;
  ids: IdGenerator;
}

/** What the baseline plan is built from; the route (origin) decides the international steps. */
function planInputFor(profile: RelocationProfile, locale: string): BaselinePlanInput {
  return {
    origin: profile.origin,
    destination: profile.destination,
    arrivalDate: profile.arrivalDate,
    arrivalTime: profile.arrivalTime,
    housingStatus: profile.housingStatus,
    transportPrefs: profile.transportPrefs,
    locale,
    intake: profile.intake,
  };
}

const bySortOrder = (a: Task, b: Task) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt;

export class PlanService {
  constructor(private readonly deps: PlanServiceDeps) {}

  /**
   * Adds statements to `uow`: new plan row, task inserts/updates/dismissals from reconcilePlan,
   * pruning to 10 versions, and a PlanEnhancementRequested event. Does not commit.
   */
  async stageBaseline(uow: UnitOfWork, args: StageBaselineArgs): Promise<StageBaselineResult> {
    const { tasks, plans, events, clock, ids } = this.deps;
    const { userId, profile } = args;
    const input = planInputFor(profile, args.locale);
    const contextHash = await sha256Hex(planContextKey(input));
    const draft = buildBaselinePlan(input);
    const result = reconcilePlan(args.existing, draft);
    const now = clock.now();

    const fresh: NewTask[] = result.toInsert.map((d) => ({
      id: ids.next(),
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
    tasks.insertMany(uow, fresh);
    for (const { id, patch } of result.toUpdate) tasks.update(uow, userId, id, patch, now);
    if (result.toDismiss.length > 0) tasks.dismissMany(uow, userId, result.toDismiss, now);

    const patches = new Map(result.toUpdate.map((u) => [u.id, u.patch]));
    const dismissed = new Set(result.toDismiss);
    const applied: Task[] = [
      ...args.existing.map((t): Task => {
        if (dismissed.has(t.id))
          return { ...t, status: "DISMISSED", completedAt: null, updatedAt: now };
        const patch = patches.get(t.id);
        return patch === undefined ? t : { ...t, ...patch, updatedAt: now };
      }),
      ...fresh.map((t): Task => ({ ...t, completedAt: null })),
    ];

    const common = {
      contextHash,
      summary: draft.summary,
      inserted: fresh.length,
      updated: result.toUpdate.length,
      dismissed: result.toDismiss.length,
      tasks: applied,
    };
    if (args.latestContextHash === contextHash) {
      return { version: args.latestVersion, ...common };
    }

    const version = args.latestVersion + 1;
    plans.insert(uow, {
      id: ids.next(),
      userId,
      version,
      summary: draft.summary,
      generatedBy: "baseline",
      trigger: args.trigger,
      contextHash,
      createdAt: now,
    });
    plans.pruneOld(uow, userId, PLAN_VERSIONS_KEPT);
    events.publish(uow, {
      type: "PlanEnhancementRequested",
      userId,
      planVersion: version,
      contextHash,
    });
    return { version, ...common };
  }

  /**
   * Keeps what the plan looked like before the destination changed: destination, arrival date,
   * summary and every task that was not dismissed. Does nothing when there was no plan yet.
   * Adds to `uow`; does not commit.
   */
  stageArchive(
    uow: UnitOfWork,
    args: { userId: string; profile: RelocationProfile; summary: string | null; tasks: Task[] },
  ): void {
    const tasks = args.tasks.filter((t) => t.status !== "DISMISSED");
    if (args.summary === null || tasks.length === 0) return;
    this.deps.plans.archive(
      uow,
      {
        id: this.deps.ids.next(),
        userId: args.userId,
        destination: args.profile.destination,
        arrivalDate: args.profile.arrivalDate,
        summary: args.summary,
        tasks: tasks.map((t) => ({
          title: t.title,
          phase: t.phase,
          status: t.status === "DONE" ? "DONE" : "OPEN",
          dueDate: t.dueDate,
        })),
        archivedAt: this.deps.clock.now(),
      },
      PAST_PLANS_KEPT,
    );
  }

  async listPast(userId: string): Promise<PastPlanRecord[]> {
    return this.deps.plans.listPast(userId);
  }

  /**
   * One read batch; a profile without a plan (R0 users) gets its baseline plan once, and a plan
   * built from an older template set or route is refreshed once (see TEMPLATE_SET).
   */
  async get(userId: string): Promise<PlanView> {
    const snapshot = await this.deps.snapshots.load(userId);
    const profile = snapshot.profile;
    if (profile === null) throw new OnboardingRequiredError();
    const latest = snapshot.latestPlan;
    if (latest === null) return this.generate(userId, profile, snapshot, "onboarding");
    if (await this.isStale(profile, latest.contextHash)) {
      const refreshed = await this.tryGenerate(userId, profile, snapshot);
      if (refreshed !== null) return refreshed;
    }
    return this.view(profile, {
      version: latest.version,
      summary: latest.summary,
      generatedBy: latest.generatedBy,
      generatedAt: latest.createdAt,
      tasks: snapshot.tasks,
    });
  }

  /**
   * Rebuilds the plan once when its hash no longer matches the profile (a new template set, Dec
   * 2026: fewer, route-aware steps). Done tasks stay done; dropped steps are dismissed. Called on
   * the dashboard and task list so a returning mover sees the new plan wherever they land.
   */
  async refreshIfStale(userId: string): Promise<void> {
    const snapshot = await this.deps.snapshots.load(userId);
    const { profile, latestPlan } = snapshot;
    if (profile === null || latestPlan === null) return;
    if (!(await this.isStale(profile, latestPlan.contextHash))) return;
    await this.tryGenerate(userId, profile, snapshot);
  }

  /** True when the saved plan was built from other inputs or an older template set. */
  async isStale(profile: RelocationProfile, contextHash: string): Promise<boolean> {
    return (await sha256Hex(planContextKey(planInputFor(profile, PLAN_LOCALE)))) !== contextHash;
  }

  /**
   * Two requests on one page load can both see a stale plan. The second write hits the unique
   * (user, version) and (user, template) indexes and fails; that request keeps the saved plan.
   */
  private async tryGenerate(
    userId: string,
    profile: RelocationProfile,
    snapshot: OnboardingSnapshot,
  ): Promise<PlanView | null> {
    try {
      return await this.generate(userId, profile, snapshot, "profile_changed");
    } catch (error) {
      if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) return null;
      throw error;
    }
  }

  /** Always writes a new version (the mover asked for it), even when the context is unchanged. */
  async regenerate(userId: string): Promise<PlanView> {
    const snapshot = await this.deps.snapshots.load(userId);
    if (snapshot.profile === null) throw new OnboardingRequiredError();
    return this.generate(userId, snapshot.profile, snapshot, "manual");
  }

  private async generate(
    userId: string,
    profile: RelocationProfile,
    snapshot: OnboardingSnapshot,
    trigger: PlanTrigger,
  ): Promise<PlanView> {
    const uow = this.deps.uow();
    const staged = await this.stageBaseline(uow, {
      userId,
      profile,
      locale: PLAN_LOCALE,
      trigger,
      existing: snapshot.tasks,
      latestVersion: snapshot.latestPlan?.version ?? 0,
    });
    await uow.commit();
    return this.view(profile, {
      version: staged.version,
      summary: staged.summary,
      generatedBy: "baseline",
      generatedAt: this.deps.clock.now(),
      tasks: staged.tasks,
    });
  }

  private view(
    profile: RelocationProfile,
    plan: Pick<PlanView, "version" | "summary" | "generatedBy" | "generatedAt" | "tasks">,
  ): PlanView {
    const days = daysUntilArrival(
      profile.arrivalDate,
      this.deps.clock.now(),
      profile.destinationTz,
    );
    return {
      ...plan,
      lateArrival: isLateArrival(profile.arrivalTime),
      journeyPhase: journeyPhaseFor(days).phase,
      currentDayIndex: currentDayIndex(days),
      tasks: plan.tasks.filter((t) => t.status !== "DISMISSED").sort(bySortOrder),
    };
  }
}
