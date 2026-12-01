/**
 * The unit-of-work port services see (06 §6). Statements are added by repositories in
 * `infra/db`; services only commit and read affected-row counts, so this stays free of Drizzle.
 */
export interface UnitOfWork {
  readonly size: number;
  /** Runs every added statement atomically; returns per-statement results. A second commit() throws. */
  commit(): Promise<unknown[]>;
}

/** Rows changed by statement i of a committed unit of work (D1 result meta.changes). */
export function changesOf(results: unknown[], index: number): number {
  const result = results[index] as { meta?: { changes?: number } } | undefined;
  return result?.meta?.changes ?? 0;
}
