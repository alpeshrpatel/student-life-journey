import { and, asc, count, eq } from "drizzle-orm";
import type {
  UserContextData,
  UserContextReader,
} from "../../../modules/planning/user-context-service.js";
import type { Db } from "../client.js";
import { profile as profileTable, relocationProfile, task } from "../schema/index.js";
import { toRelocationProfile } from "./relocation-repository.js";
import { toProfile } from "./profile-repository.js";
import { toTask } from "./task-repository.js";

/** Profile, open tasks, the DONE count and preferences in one D1 batch. */
export class DrizzleUserContextReader implements UserContextReader {
  constructor(private readonly db: Db) {}

  async load(userId: string): Promise<UserContextData> {
    const [profiles, open, done, prefs] = await this.db.batch([
      this.db.select().from(relocationProfile).where(eq(relocationProfile.userId, userId)).limit(1),
      this.db
        .select()
        .from(task)
        .where(and(eq(task.userId, userId), eq(task.status, "OPEN")))
        .orderBy(asc(task.sortOrder), asc(task.createdAt)),
      this.db
        .select({ n: count() })
        .from(task)
        .where(and(eq(task.userId, userId), eq(task.status, "DONE"))),
      this.db.select().from(profileTable).where(eq(profileTable.userId, userId)).limit(1),
    ]);
    const profile = profiles[0];
    return {
      profile: profile === undefined ? null : toRelocationProfile(profile),
      openTasks: open.map(toTask),
      doneCount: done[0]?.n ?? 0,
      preferences: toProfile(prefs[0]),
    };
  }
}
