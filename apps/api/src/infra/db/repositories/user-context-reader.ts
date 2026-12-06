import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import type {
  UserContextData,
  UserContextReader,
} from "../../../modules/planning/user-context-service.js";
import type { Db } from "../client.js";
import {
  housingOption,
  profile as profileTable,
  relocationProfile,
  task,
} from "../schema/index.js";
import { toRelocationProfile } from "./relocation-repository.js";
import { toProfile } from "./profile-repository.js";
import { toTask } from "./task-repository.js";

/** Profile, open tasks, task rows for readiness and the DONE count, preferences and housing options in one D1 batch. */
export class DrizzleUserContextReader implements UserContextReader {
  constructor(private readonly db: Db) {}

  async load(userId: string): Promise<UserContextData> {
    const [profiles, open, rows, prefs, options] = await this.db.batch([
      this.db.select().from(relocationProfile).where(eq(relocationProfile.userId, userId)).limit(1),
      this.db
        .select()
        .from(task)
        .where(and(eq(task.userId, userId), eq(task.status, "OPEN")))
        .orderBy(asc(task.sortOrder), asc(task.createdAt)),
      // Three small columns for the readiness score; the DONE count comes from the same rows.
      this.db
        .select({ category: task.category, priority: task.priority, status: task.status })
        .from(task)
        .where(and(eq(task.userId, userId), inArray(task.status, ["OPEN", "DONE"]))),
      this.db.select().from(profileTable).where(eq(profileTable.userId, userId)).limit(1),
      this.db
        .select({
          label: housingOption.label,
          monthlyTotalMinor: housingOption.monthlyTotalMinor,
          moveInTotalMinor: housingOption.moveInTotalMinor,
          verdict: housingOption.verdict,
          riskFlags: housingOption.riskFlags,
        })
        .from(housingOption)
        .where(and(eq(housingOption.userId, userId), isNull(housingOption.archivedAt)))
        .orderBy(desc(housingOption.createdAt), desc(housingOption.id))
        .limit(10),
    ]);
    const profile = profiles[0];
    return {
      profile: profile === undefined ? null : toRelocationProfile(profile),
      openTasks: open.map(toTask),
      taskRows: rows,
      preferences: toProfile(prefs[0]),
      housingOptions: options.map((o) => ({
        label: o.label,
        monthlyTotalMinor: o.monthlyTotalMinor,
        moveInTotalMinor: o.moveInTotalMinor,
        verdict: o.verdict,
        riskCount: o.riskFlags.length,
      })),
    };
  }
}
