import type { PlanDraft, PlanTaskDraft, TaskSource, TaskStatus } from "../tasks/types.js";

export interface ExistingTaskRef {
  id: string;
  templateKey: string | null;
  status: TaskStatus;
  source: TaskSource;
}

export interface TaskUpdate {
  id: string;
  patch: Pick<
    PlanTaskDraft,
    | "title"
    | "reason"
    | "priority"
    | "phase"
    | "dayIndex"
    | "category"
    | "estimateMinutes"
    | "dueDate"
    | "sortOrder"
  >;
}

export interface ReconcileResult {
  /** New template keys. */
  toInsert: PlanTaskDraft[];
  /** Existing OPEN baseline/AI tasks whose content follows the new draft. */
  toUpdate: TaskUpdate[];
  /** Ids of OPEN BASELINE tasks whose key is no longer in the draft. */
  toDismiss: string[];
  unchanged: number;
}

/**
 * Pure merge of a fresh baseline draft into the mover's existing tasks. DONE and
 * DISMISSED tasks are never touched or re-opened; USER and AI tasks are never dismissed.
 */
export function reconcilePlan(
  existing: readonly ExistingTaskRef[],
  draft: PlanDraft,
): ReconcileResult {
  const draftKeys = new Set<string>();
  for (const task of draft.tasks) {
    if (draftKeys.has(task.templateKey)) throw new RangeError("duplicate templateKey");
    draftKeys.add(task.templateKey);
  }

  const byKey = new Map<string, ExistingTaskRef>();
  for (const task of existing) {
    if (task.templateKey !== null) byKey.set(task.templateKey, task);
  }

  const result: ReconcileResult = { toInsert: [], toUpdate: [], toDismiss: [], unchanged: 0 };
  for (const d of draft.tasks) {
    const e = byKey.get(d.templateKey);
    if (e === undefined) {
      result.toInsert.push(d);
    } else if (e.status === "OPEN") {
      result.toUpdate.push({
        id: e.id,
        patch: {
          title: d.title,
          reason: d.reason,
          priority: d.priority,
          phase: d.phase,
          dayIndex: d.dayIndex,
          category: d.category,
          estimateMinutes: d.estimateMinutes,
          dueDate: d.dueDate,
          sortOrder: d.sortOrder,
        },
      });
    } else {
      result.unchanged++;
    }
  }

  for (const e of existing) {
    if (e.source !== "BASELINE") continue; // USER and AI tasks are managed elsewhere
    if (e.status === "OPEN" && e.templateKey !== null && !draftKeys.has(e.templateKey)) {
      result.toDismiss.push(e.id);
    }
  }
  return result;
}
