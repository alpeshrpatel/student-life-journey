import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type {
  HousingContext,
  HousingOptionRecord,
  HousingOptionRepository,
  OptionScope,
} from "../../../modules/housing/ports.js";
import { MAX_ACTIVE_OPTIONS } from "../../../modules/housing/ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import { housingOption, profile, relocationProfile } from "../schema/index.js";
import { asDbUnitOfWork } from "../unit-of-work.js";
import { toProfile } from "./profile-repository.js";
import { toRelocationProfile } from "./relocation-repository.js";

type Row = typeof housingOption.$inferSelect;

function toRecord(row: Row): HousingOptionRecord {
  return {
    id: row.id,
    userId: row.userId,
    label: row.label,
    inputs: row.inputs,
    riskKeys: row.riskFlags,
    inputSource: row.inputSource,
    monthlyTotalMinor: row.monthlyTotalMinor,
    moveInTotalMinor: row.moveInTotalMinor,
    verdict: row.verdict,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

export class DrizzleHousingOptionRepository implements HousingOptionRepository {
  constructor(private readonly db: Db) {}

  async loadContext(userId: string, scope: OptionScope): Promise<HousingContext> {
    const relocationQuery = this.db
      .select()
      .from(relocationProfile)
      .where(eq(relocationProfile.userId, userId))
      .limit(1);
    const profileQuery = this.db.select().from(profile).where(eq(profile.userId, userId)).limit(1);
    if (scope === "none") {
      const [relocations, prefs] = await this.db.batch([relocationQuery, profileQuery]);
      return {
        relocation: relocations[0] === undefined ? null : toRelocationProfile(relocations[0]),
        preferences: toProfile(prefs[0]),
        options: [],
      };
    }
    const where =
      scope === "active"
        ? and(eq(housingOption.userId, userId), isNull(housingOption.archivedAt))
        : and(
            eq(housingOption.userId, userId),
            eq(housingOption.id, scope.id),
            isNull(housingOption.archivedAt),
          );
    const [relocations, prefs, options] = await this.db.batch([
      relocationQuery,
      profileQuery,
      this.db
        .select()
        .from(housingOption)
        .where(where)
        .orderBy(desc(housingOption.createdAt), desc(housingOption.id)),
    ]);
    return {
      relocation: relocations[0] === undefined ? null : toRelocationProfile(relocations[0]),
      preferences: toProfile(prefs[0]),
      options: options.map(toRecord),
    };
  }

  stageInsertWithinLimit(uow: UnitOfWork, r: HousingOptionRecord): void {
    // One statement, so two racing requests cannot both slip past the limit.
    asDbUnitOfWork(uow).add(
      this.db.insert(housingOption).select(sql`
        SELECT ${r.id}, ${r.userId}, ${r.label}, ${JSON.stringify(r.inputs)},
               ${JSON.stringify(r.riskKeys)}, ${r.inputSource}, ${r.monthlyTotalMinor},
               ${r.moveInTotalMinor}, ${r.verdict}, NULL, ${r.createdAt}, ${r.updatedAt}
        WHERE (SELECT count(*) FROM housing_option
               WHERE user_id = ${r.userId} AND archived_at IS NULL) < ${MAX_ACTIVE_OPTIONS}`),
    );
  }

  stageUpdate(uow: UnitOfWork, r: HousingOptionRecord): void {
    asDbUnitOfWork(uow).add(
      this.db
        .update(housingOption)
        .set({
          label: r.label,
          inputs: r.inputs,
          riskFlags: r.riskKeys,
          inputSource: r.inputSource,
          monthlyTotalMinor: r.monthlyTotalMinor,
          moveInTotalMinor: r.moveInTotalMinor,
          verdict: r.verdict,
          updatedAt: new Date(r.updatedAt),
        })
        .where(
          and(
            eq(housingOption.userId, r.userId),
            eq(housingOption.id, r.id),
            isNull(housingOption.archivedAt),
          ),
        ),
    );
  }

  stageArchive(uow: UnitOfWork, userId: string, id: string, now: number): void {
    asDbUnitOfWork(uow).add(
      this.db
        .update(housingOption)
        .set({ archivedAt: new Date(now), updatedAt: new Date(now) })
        .where(
          and(
            eq(housingOption.userId, userId),
            eq(housingOption.id, id),
            isNull(housingOption.archivedAt),
          ),
        ),
    );
  }
}
