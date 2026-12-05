import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { PlaceCache, ProviderPlace } from "../../../modules/places/ports.js";
import type { Db } from "../client.js";
import { placeCache } from "../schema/index.js";

const PlacesSchema = z.array(
  z.object({
    provider: z.string(),
    externalId: z.string(),
    name: z.string(),
    category: z.enum(["GROCERY", "PHARMACY", "HEALTHCARE", "TRANSIT", "LAUNDRY"]),
    address: z.string(),
    lat: z.number(),
    lng: z.number(),
  }),
);

export class DrizzlePlaceCache implements PlaceCache {
  constructor(private readonly db: Db) {}

  async get(provider: string, category: string, cell: string, now: number) {
    const rows = await this.db
      .select()
      .from(placeCache)
      .where(
        and(
          eq(placeCache.provider, provider),
          eq(placeCache.category, category),
          eq(placeCache.cell, cell),
        ),
      );
    const row = rows[0];
    if (row === undefined || row.expiresAt.getTime() <= now) return null;
    const parsed = PlacesSchema.safeParse(row.payload);
    return parsed.success ? { places: parsed.data, fetchedAt: row.fetchedAt.getTime() } : null;
  }

  async put(
    provider: string,
    category: string,
    cell: string,
    places: ProviderPlace[],
    now: number,
    ttlMs: number,
  ): Promise<void> {
    const values = { payload: places, fetchedAt: new Date(now), expiresAt: new Date(now + ttlMs) };
    await this.db
      .insert(placeCache)
      .values({ provider, category, cell, ...values })
      .onConflictDoUpdate({
        target: [placeCache.provider, placeCache.category, placeCache.cell],
        set: values,
      });
  }
}
