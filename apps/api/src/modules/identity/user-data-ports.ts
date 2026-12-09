import type { UnitOfWork } from "../../shared/unit-of-work.js";

/** Everything stored about one person, as plain JSON-safe rows (own id left out). */
export interface UserDataRows {
  profile: Record<string, unknown> | null;
  relocation: Record<string, unknown> | null;
  plans: Record<string, unknown>[];
  pastPlans: Record<string, unknown>[];
  tasks: Record<string, unknown>[];
  housingOptions: Record<string, unknown>[];
  savedPlaces: Record<string, unknown>[];
  conversation: Record<string, unknown> | null;
  messages: Record<string, unknown>[];
  feedback: Record<string, unknown>[];
  notifications: Record<string, unknown>[];
}

export interface UserDataRepository {
  /** One database call (a batch) for every table. */
  readAll(userId: string): Promise<UserDataRows>;
  /** Adds every delete for the person (own tables, then the user row) to the unit of work. */
  stageDeleteAll(uow: UnitOfWork, userId: string): void;
}
