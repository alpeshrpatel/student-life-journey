export interface IdempotencyRecord {
  userId: string;
  key: string;
  route: string;
  requestHash: string;
  responseStatus: number;
  responseBody: string;
  /** Epoch milliseconds. */
  createdAt: number;
}

export interface IdempotencyRepository {
  find(userId: string, key: string): Promise<IdempotencyRecord | null>;
  /** INSERT … ON CONFLICT DO NOTHING: a concurrent duplicate is harmless. */
  save(record: IdempotencyRecord): Promise<void>;
  /** Deletes keys created before `before` (daily cron, S-R1-015). Returns rows deleted. */
  deleteOlderThan(before: number): Promise<number>;
}
