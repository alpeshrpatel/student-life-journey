import { asc, desc, eq } from "drizzle-orm";
import type {
  OnboardingSnapshot,
  OnboardingSnapshotReader,
} from "../../../modules/relocation/ports.js";
import type { Db } from "../client.js";
import { plan, profile as profileTable, relocationProfile, task } from "../schema/index.js";
import { toProfile } from "./profile-repository.js";
import { toPlanRecord } from "./plan-repository.js";
import { toRelocationProfile } from "./relocation-repository.js";
import { toTask } from "./task-repository.js";

/** Profile, tasks, latest plan and settings for one user in a single D1 batch (one database call). */
export class DrizzleOnboardingSnapshotReader implements OnboardingSnapshotReader {
  constructor(private readonly db: Db) {}

  async load(userId: string): Promise<OnboardingSnapshot> {
    const [profiles, tasks, plans, prefs] = await this.db.batch([
      this.db.select().from(relocationProfile).where(eq(relocationProfile.userId, userId)).limit(1),
      this.db
        .select()
        .from(task)
        .where(eq(task.userId, userId))
        .orderBy(asc(task.sortOrder), asc(task.createdAt)),
      this.db
        .select()
        .from(plan)
        .where(eq(plan.userId, userId))
        .orderBy(desc(plan.version))
        .limit(1),
      this.db.select().from(profileTable).where(eq(profileTable.userId, userId)).limit(1),
    ]);
    const profile = profiles[0];
    const latest = plans[0];
    return {
      profile: profile === undefined ? null : toRelocationProfile(profile),
      tasks: tasks.map(toTask),
      latestPlan: latest === undefined ? null : toPlanRecord(latest),
      preferences: toProfile(prefs[0]),
    };
  }
}
