import { describe, expect, it } from "vitest";
import type { PlanDraft, PlanTaskDraft } from "../tasks/types.js";
import { buildBaselinePlan, type BaselinePlanInput } from "./build-baseline-plan.js";
import { reconcilePlan, type ExistingTaskRef } from "./reconcile.js";

const INPUT: BaselinePlanInput = {
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  housingStatus: "SEARCHING",
  transportPrefs: ["PUBLIC_TRANSIT"],
  locale: "en",
};

const draftTask = (templateKey: string, overrides: Partial<PlanTaskDraft> = {}): PlanTaskDraft => ({
  templateKey,
  title: `Title ${templateKey}`,
  reason: "Reason",
  priority: "HIGH",
  phase: "FIRST_24_HOURS",
  dayIndex: null,
  category: "CONNECTIVITY",
  estimateMinutes: 10,
  dueDate: "2026-11-16",
  sortOrder: 1,
  ...overrides,
});
const draft = (...tasks: PlanTaskDraft[]): PlanDraft => ({ summary: "s", tasks });
const ref = (
  id: string,
  templateKey: string | null,
  overrides: Partial<ExistingTaskRef> = {},
): ExistingTaskRef => ({
  id,
  templateKey,
  status: "OPEN",
  source: "BASELINE",
  ...overrides,
});

/** Simulates writing a result: inserted drafts become OPEN baseline tasks; dismissed ones DISMISSED. */
function apply(existing: ExistingTaskRef[], plan: PlanDraft): ExistingTaskRef[] {
  const result = reconcilePlan(existing, plan);
  const dismissed = new Set(result.toDismiss);
  return [
    ...existing.map((e) => (dismissed.has(e.id) ? { ...e, status: "DISMISSED" as const } : e)),
    ...result.toInsert.map((d, i) => ref(`new-${String(i)}-${d.templateKey}`, d.templateKey)),
  ];
}

describe("reconcilePlan", () => {
  it("AC1: a DONE task is never touched", () => {
    const result = reconcilePlan(
      [ref("t1", "week.d1.check_home", { status: "DONE" })],
      draft(draftTask("week.d1.check_home", { title: "New text" })),
    );
    expect(result).toEqual({ toInsert: [], toUpdate: [], toDismiss: [], unchanged: 1 });
  });

  it("AC2: an OPEN baseline task missing from the draft is dismissed", () => {
    expect(reconcilePlan([ref("t1", "before.housing.find")], draft()).toDismiss).toEqual(["t1"]);
  });

  it("AC3: USER and AI tasks never appear in any list", () => {
    const result = reconcilePlan(
      [ref("u1", null, { source: "USER" }), ref("a1", "ai.extra", { source: "AI" })],
      draft(draftTask("week.d1.check_home")),
    );
    expect(result.toDismiss).toEqual([]);
    expect(result.toUpdate).toEqual([]);
    expect(result.toInsert.map((d) => d.templateKey)).toEqual(["week.d1.check_home"]);
  });

  it("AC4: reconciling twice leaves nothing to insert or dismiss", () => {
    const plan = buildBaselinePlan(INPUT);
    const afterFirst = apply([], plan);
    const second = reconcilePlan(afterFirst, plan);
    expect(second.toInsert).toEqual([]);
    expect(second.toDismiss).toEqual([]);
  });

  it("AC5: duplicate keys in the draft throw", () => {
    expect(() => reconcilePlan([], draft(draftTask("k"), draftTask("k")))).toThrow(RangeError);
  });

  it("AC6: a DISMISSED baseline task in the draft is neither inserted nor updated", () => {
    const result = reconcilePlan(
      [ref("t1", "week.d1.check_home", { status: "DISMISSED" })],
      draft(draftTask("week.d1.check_home")),
    );
    expect(result.toInsert).toEqual([]);
    expect(result.toUpdate).toEqual([]);
    expect(result.unchanged).toBe(1);
  });

  it("housing status flip scenario", () => {
    const tasks = apply([], buildBaselinePlan(INPUT));
    const findId = tasks.find((t) => t.templateKey === "before.housing.find")?.id ?? "";
    const secured = buildBaselinePlan({ ...INPUT, housingStatus: "SECURED" });
    const result = reconcilePlan(tasks, secured);
    expect(result.toDismiss).toEqual([findId]);
    expect(result.toInsert.map((d) => d.templateKey)).toEqual([
      "before.housing.confirm_move_in",
      "docs.lease",
    ]);
    const done = tasks.map((t) => (t.id === findId ? { ...t, status: "DONE" as const } : t));
    expect(reconcilePlan(done, secured).toDismiss).toEqual([]);
  });

  it("arrival date change updates dueDate of OPEN tasks only", () => {
    const first = buildBaselinePlan(INPUT);
    const tasks = apply([], first).map((t) =>
      t.templateKey === "week.d1.check_home" ? { ...t, status: "DONE" as const } : t,
    );
    const later = buildBaselinePlan({ ...INPUT, arrivalDate: "2026-11-20" });
    const result = reconcilePlan(tasks, later);
    const updatedIds = new Set(result.toUpdate.map((u) => u.id));
    const internet = tasks.find((t) => t.templateKey === "week.d1.check_home");
    expect(updatedIds.has(internet?.id ?? "")).toBe(false);
    const reach = tasks.find((t) => t.templateKey === "day0.essentials_nearby");
    expect(result.toUpdate.find((u) => u.id === reach?.id)?.patch.dueDate).toBe("2026-11-20");
  });
});
