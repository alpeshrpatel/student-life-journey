import type { Clock } from "@slj/domain";
import type { UnitOfWork } from "../../shared/unit-of-work.js";
import type { AuditService } from "./audit-service.js";
import type { UserDataRepository, UserDataRows } from "./user-data-ports.js";

export interface DataExport extends UserDataRows {
  exportVersion: 1;
  generatedAt: string;
  account: { createdAt: string | null; isGuest: boolean; email: string | null };
  notes: string[];
}

/** Plain-language notes shipped inside every export (06 §15). */
export const EXPORT_NOTES = [
  "This file holds what you entered and what the plan made from it: your profile, move details, plan, tasks, housing numbers, saved places and conversation.",
  "Operational records (sign-in sessions, usage counters, AI call metadata without content) are not included. They hold nothing you typed and are deleted on the schedule in the privacy notice.",
  "Anonymous usage statistics, if you allowed them, are stored under a pseudonymous ID. Ask for them through the contact address in the privacy notice.",
] as const;

/** The two rights people use most: a copy of their data, and deleting all of it (06 §15). */
export class DataRightsService {
  constructor(
    private readonly deps: {
      data: UserDataRepository;
      audit: AuditService;
      uow: () => UnitOfWork;
      clock: Clock;
    },
  ) {}

  async exportFor(user: {
    id: string;
    email: string;
    isGuest: boolean;
    createdAt: number | null;
  }): Promise<DataExport> {
    const rows = await this.deps.data.readAll(user.id);
    // Written after the read so a failed read leaves no entry; losing the entry never blocks the file.
    await this.deps.audit.record({ userId: user.id, action: "data_exported" });
    return {
      exportVersion: 1,
      generatedAt: new Date(this.deps.clock.now()).toISOString(),
      account: {
        createdAt: user.createdAt === null ? null : new Date(user.createdAt).toISOString(),
        isGuest: user.isGuest,
        email: user.isGuest ? null : user.email,
      },
      ...rows,
      notes: [...EXPORT_NOTES],
    };
  }

  /** Removes everything and records the deletion under a hash in one atomic batch. */
  async deleteAccount(userId: string): Promise<void> {
    const uow = this.deps.uow();
    await this.deps.audit.stage(uow, { userId, action: "account_deleted" });
    this.deps.data.stageDeleteAll(uow, userId);
    await uow.commit();
  }
}
