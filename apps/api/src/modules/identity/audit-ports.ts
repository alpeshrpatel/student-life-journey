import type { UnitOfWork } from "../../shared/unit-of-work.js";

export type AuditAction =
  | "sign_in"
  | "sign_out_everywhere"
  | "data_exported"
  | "account_deleted"
  | "consent_changed"
  | "account_linked"
  | "account_unlinked";

export interface AuditEntry {
  id: string;
  userRef: string;
  action: AuditAction;
  meta: Record<string, string | number | boolean>;
  createdAt: number;
}

/** Append-only on purpose: there is no update and no delete (retention deletes by age). */
export interface AuditRepository {
  stage(uow: UnitOfWork, entry: AuditEntry): void;
  listByRef(userRef: string, limit: number): Promise<AuditEntry[]>;
}
