import type { Clock, IdGenerator } from "@slj/domain";
import { hmacHex } from "../../shared/hash.js";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { AuditAction, AuditRepository } from "./audit-ports.js";

type Meta = Record<string, string | number | boolean>;

/**
 * Audit trail that survives account deletion without naming anyone (06 §8).
 * The reference is HMAC(server secret, user id), so it cannot be reversed to the id.
 */
export class AuditService {
  constructor(
    private readonly deps: {
      repo: AuditRepository;
      secret: string;
      clock: Clock;
      ids: IdGenerator;
      uow: () => UnitOfWork;
      warn: (error: unknown) => void;
    },
  ) {}

  userRef(userId: string): Promise<string> {
    return hmacHex(this.deps.secret, `audit:${userId}`);
  }

  /** Adds the entry to the caller's unit of work, so it commits (or fails) with the action. */
  async stage(
    uow: UnitOfWork,
    entry: { userId: string; action: AuditAction; meta?: Meta },
  ): Promise<void> {
    this.deps.repo.stage(uow, {
      id: this.deps.ids.next(),
      userRef: await this.userRef(entry.userId),
      action: entry.action,
      meta: entry.meta ?? {},
      createdAt: this.deps.clock.now(),
    });
  }

  /** Own unit of work, for hooks. Never throws: an audit failure must not block the user. */
  async record(entry: { userId: string; action: AuditAction; meta?: Meta }): Promise<void> {
    try {
      const uow = this.deps.uow();
      await this.stage(uow, entry);
      await uow.commit();
    } catch (error) {
      this.deps.warn(error);
    }
  }

  async listByRef(userRef: string, limit = 50) {
    return this.deps.repo.listByRef(userRef, limit);
  }
}
