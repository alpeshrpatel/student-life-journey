import { describe, expect, it } from "vitest";
import { en } from "../i18n/en.js";
import { domainMessage } from "../i18n/index.js";
import { isValidDayIndex } from "../tasks/types.js";
import { DAY_THEMES, TASK_TEMPLATES } from "./templates.js";

const byPhase = (phase: string) => TASK_TEMPLATES.filter((t) => t.phase === phase);

describe("baseline task templates", () => {
  it("AC1: unique keys and the required counts", () => {
    const keys = TASK_TEMPLATES.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(byPhase("BEFORE_ARRIVAL")).toHaveLength(10);
    expect(byPhase("FIRST_24_HOURS")).toHaveLength(12);
    expect(byPhase("FIRST_7_DAYS").length).toBeGreaterThanOrEqual(14);
    expect(byPhase("ONGOING")).toHaveLength(13);
    for (let day = 1; day <= 7; day++) {
      const always = byPhase("FIRST_7_DAYS").filter(
        (t) => t.dayIndex === day && t.when === "ALWAYS",
      );
      expect(always.length, `day ${String(day)}`).toBeGreaterThanOrEqual(2);
    }
    expect(TASK_TEMPLATES.length).toBeGreaterThanOrEqual(39);
    expect(DAY_THEMES).toHaveLength(7);
  });

  it("first-24-hour priorities: three critical, five high, the rest medium", () => {
    expect(byPhase("FIRST_24_HOURS").map((t) => t.priority)).toEqual([
      ...Array<string>(3).fill("CRITICAL"),
      ...Array<string>(5).fill("HIGH"),
      ...Array<string>(4).fill("MEDIUM"),
    ]);
    expect(byPhase("FIRST_24_HOURS").every((t) => t.dueOffsetDays === 0)).toBe(true);
    expect(byPhase("FIRST_7_DAYS").every((t) => t.dueOffsetDays === (t.dayIndex ?? 0) - 1)).toBe(
      true,
    );
    // Routines have no date; the "settle" milestones are due 14, 21, 30, 60 and 90 days after arrival.
    const routines = byPhase("ONGOING").filter((t) => t.key.startsWith("ongoing."));
    expect(routines.every((t) => t.dueOffsetDays === null)).toBe(true);
    const milestones = byPhase("ONGOING").filter((t) => t.key.startsWith("settle."));
    expect(milestones.map((t) => t.dueOffsetDays)).toEqual([14, 14, 21, 30, 30, 60, 60, 90]);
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
    const text = Object.entries(en)
      .filter(([key]) => !key.startsWith("task.intake."))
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
