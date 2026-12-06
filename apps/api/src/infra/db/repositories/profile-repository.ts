import { eq } from "drizzle-orm";
import {
  DEFAULT_PROFILE,
  type Profile,
  type ProfileRepository,
} from "../../../modules/identity/ports.js";
import type { UnitOfWork } from "../../../shared/unit-of-work.js";
import type { Db } from "../client.js";
import { asDbUnitOfWork } from "../unit-of-work.js";
import { profile, relocationProfile } from "../schema/index.js";

type Row = typeof profile.$inferSelect;

export function toProfile(row: Row | undefined): Profile {
  if (row === undefined) return { ...DEFAULT_PROFILE };
  return {
    displayName: row.displayName,
    contactEmail: row.contactEmail,
    locale: row.locale === "es" || row.locale === "zh-Hans" ? row.locale : "en",
    currency: row.currency,
    units: row.units,
    analyticsConsent: row.analyticsConsent,
    ageConfirmedAt: row.ageConfirmedAt?.getTime() ?? null,
    termsVersion: row.termsVersion,
    privacyVersion: row.privacyVersion,
  };
}

export class DrizzleProfileRepository implements ProfileRepository {
  constructor(private readonly db: Db) {}

  async get(userId: string): Promise<Profile> {
    const rows = await this.db.select().from(profile).where(eq(profile.userId, userId)).limit(1);
    return toProfile(rows[0]);
  }

  async getWithOnboarded(userId: string): Promise<{ profile: Profile; onboarded: boolean }> {
    const [profiles, relocations] = await this.db.batch([
      this.db.select().from(profile).where(eq(profile.userId, userId)).limit(1),
      this.db
        .select({ done: relocationProfile.onboardingCompletedAt })
        .from(relocationProfile)
        .where(eq(relocationProfile.userId, userId))
        .limit(1),
    ]);
    return {
      profile: toProfile(profiles[0]),
      onboarded: relocations[0]?.done != null,
    };
  }

  stageUpsert(uow: UnitOfWork, userId: string, next: Profile, now: number): void {
    const values = {
      displayName: next.displayName,
      contactEmail: next.contactEmail,
      locale: next.locale,
      currency: next.currency,
      units: next.units,
      analyticsConsent: next.analyticsConsent,
      ageConfirmedAt: next.ageConfirmedAt === null ? null : new Date(next.ageConfirmedAt),
      termsVersion: next.termsVersion,
      privacyVersion: next.privacyVersion,
      updatedAt: new Date(now),
    };
    asDbUnitOfWork(uow).add(
      this.db
        .insert(profile)
        .values({ userId, ...values, createdAt: new Date(now) })
        .onConflictDoUpdate({ target: profile.userId, set: values }),
    );
  }
}
