import type { BatchItem } from "drizzle-orm/batch";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { Db } from "./client.js";

export { changesOf } from "../../shared/unit-of-work.js";
export type { UnitOfWork } from "../../shared/unit-of-work.js";

/** Collects statements and runs them as one atomic D1 batch (ADR-0004, 06 §6). */
export interface DbUnitOfWork extends UnitOfWork {
  add(statement: BatchItem<"sqlite">): void;
  /** No statements → resolves [] without a database call. */
  commit(): Promise<unknown[]>;
}

const created = new WeakMap<UnitOfWork, DbUnitOfWork>();

/** Repositories receive the port type; this recovers the D1 batch behind it. */
export function asDbUnitOfWork(uow: UnitOfWork): DbUnitOfWork {
  const dbUow = created.get(uow);
  if (dbUow === undefined) throw new TypeError("UnitOfWork was not created by createUnitOfWork");
  return dbUow;
}

export function createUnitOfWork(db: Db): DbUnitOfWork {
  const statements: BatchItem<"sqlite">[] = [];
  let committed = false;
  const uow: DbUnitOfWork = {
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
  created.set(uow, uow);
  return uow;
}
