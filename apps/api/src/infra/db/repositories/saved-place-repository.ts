import { and, desc, eq, sql } from "drizzle-orm";
import {
  MAX_SAVED_PLACES,
  type SavedPlaceRecord,
  type SavedPlaceRepository,
} from "../../../modules/places/ports.js";
import type { Db } from "../client.js";
import { savedPlace } from "../schema/index.js";

type Row = typeof savedPlace.$inferSelect;

function toRecord(row: Row): SavedPlaceRecord {
  return {
    id: row.id,
    userId: row.userId,
    provider: row.provider,
    externalId: row.externalId,
    name: row.name,
    category: row.category,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    savedAt: row.savedAt.getTime(),
  };
}

export class DrizzleSavedPlaceRepository implements SavedPlaceRepository {
  constructor(private readonly db: Db) {}

  async list(userId: string): Promise<SavedPlaceRecord[]> {
    const rows = await this.db
      .select()
      .from(savedPlace)
      .where(eq(savedPlace.userId, userId))
      .orderBy(desc(savedPlace.savedAt), desc(savedPlace.id));
    return rows.map(toRecord);
  }

  async saveWithinLimit(r: SavedPlaceRecord): Promise<SavedPlaceRecord | null> {
    // One statement decides: skip when the key already exists or the user holds the maximum.
    const insert = this.db.insert(savedPlace).select(sql`
      SELECT ${r.id}, ${r.userId}, ${r.provider}, ${r.externalId}, ${r.name}, ${r.category},
             ${r.address}, ${r.lat}, ${r.lng}, ${r.savedAt}
      WHERE (SELECT count(*) FROM saved_place WHERE user_id = ${r.userId}) < ${MAX_SAVED_PLACES}
        AND NOT EXISTS (SELECT 1 FROM saved_place
                        WHERE user_id = ${r.userId} AND provider = ${r.provider}
                          AND external_id = ${r.externalId})`);
    const read = this.db
      .select()
      .from(savedPlace)
      .where(
        and(
          eq(savedPlace.userId, r.userId),
          eq(savedPlace.provider, r.provider),
          eq(savedPlace.externalId, r.externalId),
        ),
      )
      .limit(1);
    const [, rows] = await this.db.batch([insert, read]);
    const row = rows[0];
    return row === undefined ? null : toRecord(row);
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const rows = await this.db
      .delete(savedPlace)
      .where(and(eq(savedPlace.userId, userId), eq(savedPlace.id, id)))
      .returning({ id: savedPlace.id });
    return rows.length > 0;
  }
}
