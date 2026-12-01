import {
  type Clock,
  daysUntilArrival,
  type IsoDate,
  isLateArrival,
  type JourneyPhaseState,
  journeyPhaseFor,
  rankTasks,
  type ScoredTask,
  type Task,
  todayInTimeZone,
} from "@slj/domain";
import { OnboardingRequiredError } from "../../shared/errors.js";
import type { SessionUser } from "../identity/ports.js";
import type { RelocationProfile } from "../relocation/ports.js";
import { PLAN_LOCALE } from "./plan-service.js";

/** Raw data behind `UserContextService`, read in one database call. */
export interface UserContextData {
  profile: RelocationProfile | null;
  openTasks: Task[];
  doneCount: number;
}

export interface UserContextReader {
  load(userId: string): Promise<UserContextData>;
}

/** Currency is fixed until S-R1-022 derives it from the destination. */
export const PLAN_CURRENCY = "USD";

/** Everything about this mover, loaded once (reused by the AI layer, S-R1-045). */
export interface UserSnapshot {
  user: SessionUser;
  relocation: RelocationProfile;
  locale: string;
  currency: string;
  today: IsoDate;
  daysUntilArrival: number;
  journey: JourneyPhaseState;
  lateArrival: boolean;
  openTasks: Task[];
  doneCount: number;
  /** All open tasks, ranked in memory (never ORDER BY priority … LIMIT in SQL). */
  ranked: ScoredTask<Task>[];
}

export class UserContextService {
  constructor(
    private readonly reader: UserContextReader,
    private readonly clock: Clock,
  ) {}

  /** One database call. Throws OnboardingRequiredError until onboarding is complete. */
  async load(user: SessionUser): Promise<UserSnapshot> {
    const { profile, openTasks, doneCount } = await this.reader.load(user.id);
    if (profile?.onboardingCompletedAt == null) throw new OnboardingRequiredError();
    const now = this.clock.now();
    const days = daysUntilArrival(profile.arrivalDate, now, profile.destinationTz);
    const today = todayInTimeZone(now, profile.destinationTz);
    return {
      user,
      relocation: profile,
      locale: PLAN_LOCALE,
      currency: PLAN_CURRENCY,
      today,
      daysUntilArrival: days,
      journey: journeyPhaseFor(days),
      lateArrival: isLateArrival(profile.arrivalTime),
      openTasks,
      doneCount,
      ranked: rankTasks(openTasks, {
        daysUntilArrival: days,
        housingStatus: profile.housingStatus,
        today,
      }),
    };
  }
}
