import { describe, expect, it } from "vitest";
import { en } from "../i18n/en.js";
import { domainMessage } from "../i18n/index.js";
import { isValidDayIndex } from "../tasks/types.js";
import { INTAKE_TEMPLATES } from "./intake-templates.js";
import { isDocumentKey, MOVE_TEMPLATES } from "./move-templates.js";
import { DAY_THEMES, TASK_TEMPLATES } from "./templates.js";

const byPhase = (phase: string) => TASK_TEMPLATES.filter((t) => t.phase === phase);

describe("baseline task templates", () => {
  it("AC1: unique keys and a short, valuable set (Dec 9 2026)", () => {
    const keys = [...TASK_TEMPLATES, ...MOVE_TEMPLATES, ...INTAKE_TEMPLATES].map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(TASK_TEMPLATES.length).toBeLessThanOrEqual(20);
    // Amar's examples of trivial steps are gone for good.
    for (const gone of ["day0.confirm_check_in", "day0.charge_devices", "week.d1.rest"]) {
      expect(keys).not.toContain(gone);
    }
    expect(byPhase("FIRST_24_HOURS").map((t) => t.key)).toEqual(["day0.essentials_nearby"]);
    expect(DAY_THEMES).toHaveLength(7);
  });

  it("due dates follow the phase: before is before, after is after", () => {
    for (const t of [...TASK_TEMPLATES, ...MOVE_TEMPLATES]) {
      if (t.dueOffsetDays === null) continue;
      if (t.phase === "BEFORE_ARRIVAL") expect(t.dueOffsetDays, t.key).toBeLessThan(0);
      else expect(t.dueOffsetDays, t.key).toBeGreaterThanOrEqual(0);
    }
    expect(byPhase("FIRST_7_DAYS").every((t) => t.dueOffsetDays === (t.dayIndex ?? 0) - 1)).toBe(
      true,
    );
  });

  it("documents are told apart from to-dos by key", () => {
    expect(isDocumentKey("docs.passport")).toBe(true);
    expect(isDocumentKey("before.docs.id_and_papers")).toBe(true);
    expect(isDocumentKey("before.travel.documents_copies")).toBe(true);
    expect(isDocumentKey("move.before.visa")).toBe(false);
    expect(isDocumentKey(null)).toBe(false);
    for (const t of MOVE_TEMPLATES) {
      expect(en[`task.${t.key}.title`], t.key).toBeTruthy();
      expect((en[`task.${t.key}.title`] ?? "").length, t.key).toBeLessThanOrEqual(60);
      expect((en[`task.${t.key}.reason`] ?? "").length, t.key).toBeLessThanOrEqual(140);
      expect(isValidDayIndex(t.phase, t.dayIndex), t.key).toBe(true);
    }
  });

  it("AC2: every template has a title ≤ 60 and a reason ≤ 140", () => {
    for (const t of TASK_TEMPLATES) {
      const title = en[`task.${t.key}.title`];
      const reason = en[`task.${t.key}.reason`];
      expect(title, t.key).toBeTruthy();
      expect(reason, t.key).toBeTruthy();
      expect((title ?? "").length, t.key).toBeLessThanOrEqual(60);
      expect((reason ?? "").length, t.key).toBeLessThanOrEqual(140);
    }
    for (const theme of DAY_THEMES) expect(en[`day.${theme}.title`]).toBeTruthy();
  });

  it("AC3: no academic words, currency symbols or links", () => {
    // The baseline plan serves students and workers alike. Steps written for one group on purpose
    // live under `task.intake.` and are checked in intake-templates.test.ts.
    // Route steps (`task.move.`, `task.docs.`) name visas and passports on purpose (Dec 9 2026).
    const text = Object.entries(en)
      .filter(([key]) => !/^task\.(intake|move|docs)\./.test(key))
      .map(([, value]) => value)
      .join("\n")
      .toLowerCase();
    for (const word of ["course", "class", "tuition", "visa", "campus", "professor", "enrol"]) {
      expect(text, word).not.toContain(word);
    }
    expect(text).not.toMatch(/[$€£¥₹₩₽₺₫₱]/);
    expect(text).not.toContain("http");
  });

  it("AC4: only FIRST_7_DAYS templates carry a day index", () => {
    for (const t of TASK_TEMPLATES) expect(isValidDayIndex(t.phase, t.dayIndex), t.key).toBe(true);
  });

  it("domainMessage falls back to en and replaces variables", () => {
    expect(domainMessage("en", "task.before.housing.find.title", { destination: "Phoenix" })).toBe(
      "Find a place to live in Phoenix",
    );
    expect(domainMessage("fr-FR", "day.food.title")).toBe("Food");
    expect(domainMessage("en", "missing.key")).toBe("missing.key");
  });
});
