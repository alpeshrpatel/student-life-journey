import { eq } from "drizzle-orm";
import type { GeocodeCache } from "../../../modules/places/ports.js";
import type { Db } from "../client.js";
import { geocodeCache } from "../schema/index.js";

export class DrizzleGeocodeCache implements GeocodeCache {
  constructor(private readonly db: Db) {}

  async get(key: string, now: number): Promise<unknown> {
    const rows = await this.db.select().from(geocodeCache).where(eq(geocodeCache.key, key));
    const row = rows[0];
    if (row === undefined || row.expiresAt.getTime() <= now) return null;
    return row.payload;
  }

  async put(key: string, payload: unknown, now: number, ttlMs: number): Promise<void> {
    const values = {
      payload,
      fetchedAt: new Date(now),
      expiresAt: new Date(now + ttlMs),
    };
    await this.db
      .insert(geocodeCache)
      .values({ key, ...values })
      .onConflictDoUpdate({ target: geocodeCache.key, set: values });
  }
}
