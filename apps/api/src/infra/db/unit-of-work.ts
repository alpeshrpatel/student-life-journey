import type { BatchItem } from "drizzle-orm/batch";
import type { Db } from "./client.js";

/** Collects statements and runs them as one atomic D1 batch (ADR-0004, 06 §6). */
export interface UnitOfWork {
  add(statement: BatchItem<"sqlite">): void;
  readonly size: number;
  /** Runs every added statement in one atomic D1 batch; returns per-statement results. No statements → resolves [] without a database call. A second commit() throws. */
  commit(): Promise<unknown[]>;
}

export function createUnitOfWork(db: Db): UnitOfWork {
  const statements: BatchItem<"sqlite">[] = [];
  let committed = false;
  return {
    add(statement) {
      if (committed) throw new Error("UnitOfWork already committed");
      statements.push(statement);
    },
    get size() {
      return statements.length;
    },
    async commit() {
      if (committed) throw new Error("UnitOfWork already committed");
      committed = true;
      const [first, ...rest] = statements;
      if (first === undefined) return [];
      return (await db.batch([first, ...rest])) as unknown[];
    },
  };
}

/** Rows changed by statement i of a committed batch (D1 result meta.changes). */
export function changesOf(results: unknown[], index: number): number {
  const result = results[index] as { meta?: { changes?: number } } | undefined;
  return result?.meta?.changes ?? 0;
}
