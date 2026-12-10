import { redactPii, type HousingOptionSummary, type TaskSummary, type UserContext } from "@slj/ai";
import {
  type Clock,
  daysUntilArrival,
  type IsoDate,
  isLateArrival,
  type JourneyPhaseState,
  journeyPhaseFor,
  rankTasks,
  type ReadinessTask,
  type ScoredTask,
  type Task,
  todayInTimeZone,
} from "@slj/domain";
import { OnboardingRequiredError } from "../../shared/errors.js";
import type { Profile, SessionUser } from "../identity/ports.js";
import type { RelocationProfile } from "../relocation/ports.js";

/** Raw data behind `UserContextService`, read in one database call. */
export interface UserContextData {
  profile: RelocationProfile | null;
  openTasks: Task[];
  /** Category, priority and status of every OPEN and DONE task (for the readiness score). */
  taskRows: ReadinessTask[];
  preferences: Profile;
  /** Active housing options, newest first, loaded in the same batch. */
  housingOptions: HousingOptionSummary[];
  /** contextHash of the newest plan, or null before the first plan; tells a stale plan apart. */
  planContextHash: string | null;
}

export interface UserContextReader {
  load(userId: string): Promise<UserContextData>;
}

/** Everything about this mover, loaded once (reused by the AI layer, S-R1-045). */
export interface UserSnapshot {
  user: SessionUser;
  relocation: RelocationProfile;
  /** The name typed in the start flow or Settings, which wins over the sign-in name. */
  displayName: string | null;
  locale: string;
  currency: string;
  today: IsoDate;
  daysUntilArrival: number;
  journey: JourneyPhaseState;
  lateArrival: boolean;
  openTasks: Task[];
  doneCount: number;
  /** Category, priority and status of every OPEN and DONE task. */
  taskRows: ReadinessTask[];
  housingOptions: HousingOptionSummary[];
  /** All open tasks, ranked in memory (never ORDER BY priority … LIMIT in SQL). */
  ranked: ScoredTask<Task>[];
  planContextHash: string | null;
}

export class UserContextService {
  constructor(
    private readonly reader: UserContextReader,
    private readonly clock: Clock,
  ) {}

  /** One database call. Throws OnboardingRequiredError until onboarding is complete. */
  async load(user: SessionUser): Promise<UserSnapshot> {
    const { profile, openTasks, taskRows, preferences, housingOptions, planContextHash } =
      await this.reader.load(user.id);
    const doneCount = taskRows.filter((row) => row.status === "DONE").length;
    if (profile?.onboardingCompletedAt == null) throw new OnboardingRequiredError();
    const now = this.clock.now();
    const days = daysUntilArrival(profile.arrivalDate, now, profile.destinationTz);
    const today = todayInTimeZone(now, profile.destinationTz);
    return {
      user,
      relocation: profile,
      displayName: preferences.displayName,
      locale: preferences.locale,
      currency: preferences.currency,
      today,
      daysUntilArrival: days,
      journey: journeyPhaseFor(days),
      lateArrival: isLateArrival(profile.arrivalTime),
      openTasks,
      doneCount,
      taskRows,
      housingOptions,
      ranked: rankTasks(openTasks, {
        daysUntilArrival: days,
        housingStatus: profile.housingStatus,
        today,
      }),
      planContextHash,
    };
  }
}

const TOP_COUNT = 5;
const OPEN_CAP = 40;

function summarise(task: Task): TaskSummary {
  return {
    id: task.id,
    title: task.title,
    reason: task.reason,
    priority: task.priority,
    phase: task.phase,
    category: task.category,
  };
}

/** Maps the snapshot to the typed context the AI layer reads. Free text is redacted here too. */
export function toUserContext(snapshot: UserSnapshot): UserContext {
  const r = snapshot.relocation;
  return {
    userId: snapshot.user.id,
    locale: snapshot.locale,
    currency: snapshot.currency,
    relocation: {
      origin: r.origin,
      destination: r.destination,
      destinationCountryCode: r.destinationCountryCode,
      destinationTimeZone: r.destinationTz,
      arrivalDate: r.arrivalDate,
      arrivalTime: r.arrivalTime,
      monthlyBudgetMinor: r.monthlyBudgetMinor,
      transportPrefs: r.transportPrefs,
    },
    housing: {
      status: r.housingStatus,
      budgetMinor: r.housingBudgetMinor,
      options: snapshot.housingOptions.map((o) => ({ ...o, label: redactPii(o.label).text })),
    },
    journey: {
      phase: snapshot.journey.phase,
      daysUntilArrival: snapshot.daysUntilArrival,
      lateArrival: snapshot.lateArrival,
    },
    tasks: {
      top: snapshot.ranked.slice(0, TOP_COUNT).map(({ task }) => summarise(task)),
      open: snapshot.openTasks.slice(0, OPEN_CAP).map(summarise),
      doneCount: snapshot.doneCount,
    },
  };
}
