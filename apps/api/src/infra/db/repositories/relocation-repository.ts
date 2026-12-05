import { eq } from "drizzle-orm";
import type {
  RelocationProfile,
  RelocationProfileInput,
  RelocationRepository,
} from "../../../modules/relocation/ports.js";
import type { Db } from "../client.js";
import { asDbUnitOfWork, type UnitOfWork } from "../unit-of-work.js";
import { relocationProfile } from "../schema/index.js";

type Row = typeof relocationProfile.$inferSelect;

export function toRelocationProfile(row: Row): RelocationProfile {
  return {
    userId: row.userId,
    origin: row.origin,
    destination: row.destination,
    destinationCountryCode: row.destinationCountryCode,
    destinationLat: row.destinationLat,
    destinationLng: row.destinationLng,
    destinationTz: row.destinationTz,
    arrivalDate: row.arrivalDate,
    arrivalTime: row.arrivalTime,
    monthlyBudgetMinor: row.monthlyBudgetMinor,
    housingStatus: row.housingStatus,
    housingBudgetMinor: row.housingBudgetMinor,
    transportPrefs: row.transportPrefs,
    intake: row.intake ?? null,
    homeLabel: row.homeLabel,
    homeLat: row.homeLat,
    homeLng: row.homeLng,
    onboardingCompletedAt: row.onboardingCompletedAt?.getTime() ?? null,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

export class DrizzleRelocationRepository implements RelocationRepository {
  constructor(private readonly db: Db) {}

  async findByUser(userId: string): Promise<RelocationProfile | null> {
    const rows = await this.db
      .select()
      .from(relocationProfile)
      .where(eq(relocationProfile.userId, userId))
      .limit(1);
    const row = rows[0];
    return row === undefined ? null : toRelocationProfile(row);
  }

  async upsert(
    userId: string,
    input: RelocationProfileInput,
    now: number,
  ): Promise<RelocationProfile> {
    const { onboardingCompletedAt, ...rest } = input;
    const values = {
      ...rest,
      onboardingCompletedAt:
        onboardingCompletedAt === null ? null : new Date(onboardingCompletedAt),
    };
    const rows = await this.db
      .insert(relocationProfile)
      .values({ userId, ...values, createdAt: new Date(now), updatedAt: new Date(now) })
      .onConflictDoUpdate({
        target: relocationProfile.userId,
        set: { ...values, updatedAt: new Date(now) },
      })
      .returning();
    const row = rows[0];
    if (row === undefined) {
      throw new Error("Upsert of relocation profile returned no row");
    }
    return toRelocationProfile(row);
  }

  stageUpsert(uow: UnitOfWork, profile: RelocationProfile): void {
    const { userId, createdAt, updatedAt, onboardingCompletedAt, ...rest } = profile;
    const values = {
      ...rest,
      onboardingCompletedAt:
        onboardingCompletedAt === null ? null : new Date(onboardingCompletedAt),
      updatedAt: new Date(updatedAt),
    };
    asDbUnitOfWork(uow).add(
      this.db
        .insert(relocationProfile)
        .values({ userId, ...values, createdAt: new Date(createdAt) })
        .onConflictDoUpdate({ target: relocationProfile.userId, set: values }),
    );
  }

  async setDestinationGeo(
    userId: string,
    geo: { lat: number; lng: number; countryCode: string | null; timeZone: string | null },
  ): Promise<void> {
    await this.db
      .update(relocationProfile)
      .set({
        destinationLat: geo.lat,
        destinationLng: geo.lng,
        destinationCountryCode: geo.countryCode,
        destinationTz: geo.timeZone,
      })
      .where(eq(relocationProfile.userId, userId));
  }
}
