import { describe, expect, it } from "vitest";
import { en } from "../i18n/en.js";
import { domainMessage } from "../i18n/index.js";
import { isValidDayIndex } from "../tasks/types.js";
import { DAY_THEMES, TASK_TEMPLATES } from "./templates.js";

const byPhase = (phase: string) => TASK_TEMPLATES.filter((t) => t.phase === phase);

describe("TASK_TEMPLATES integrity", () => {
  it("has unique keys and at least 39 templates", () => {
    const keys = TASK_TEMPLATES.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(TASK_TEMPLATES.length).toBeGreaterThanOrEqual(39);
  });

  it("has the required count per phase", () => {
    expect(byPhase("BEFORE_ARRIVAL")).toHaveLength(8);
    expect(byPhase("FIRST_24_HOURS")).toHaveLength(12);
    expect(byPhase("FIRST_7_DAYS").length).toBeGreaterThanOrEqual(14);
    expect(byPhase("ONGOING")).toHaveLength(5);
  });

  it("gives every day 1-7 two or more templates", () => {
    for (let day = 1; day <= 7; day++) {
      expect(TASK_TEMPLATES.filter((t) => t.dayIndex === day).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("uses valid day indexes: null outside FIRST_7_DAYS (AC4)", () => {
    for (const t of TASK_TEMPLATES) {
      expect(isValidDayIndex(t.phase, t.dayIndex), t.key).toBe(true);
      if (t.phase !== "FIRST_7_DAYS") expect(t.dayIndex, t.key).toBeNull();
    }
  });

  it("sets due dates as the story says", () => {
    for (const t of byPhase("FIRST_24_HOURS")) expect(t.dueOffsetDays).toBe(0);
    for (const t of byPhase("FIRST_7_DAYS")) expect(t.dueOffsetDays).toBe((t.dayIndex ?? 0) - 1);
    for (const t of byPhase("ONGOING")) expect(t.dueOffsetDays).toBeNull();
  });

  it("sets FIRST_24_HOURS priorities 3 CRITICAL, 5 HIGH, 4 MEDIUM in order", () => {
    const sorted = [...byPhase("FIRST_24_HOURS")].sort((a, b) => a.order - b.order);
    expect(sorted.map((t) => t.priority)).toEqual([
      ...Array<string>(3).fill("CRITICAL"),
      ...Array<string>(5).fill("HIGH"),
      ...Array<string>(4).fill("MEDIUM"),
    ]);
  });

  it("uses the USES_* conditions only on day 4", () => {
    const conditional = TASK_TEMPLATES.filter((t) => t.when.startsWith("USES_"));
    expect(conditional.map((t) => t.when).sort()).toEqual([
      "USES_BIKE",
      "USES_CAR",
      "USES_TRANSIT",
    ]);
    for (const t of conditional) expect(t.dayIndex).toBe(4);
  });

  it("has seven day themes with titles", () => {
    expect(DAY_THEMES).toHaveLength(7);
    for (const theme of DAY_THEMES) expect(en[`day.${theme}.title`], theme).toBeTruthy();
  });
});

describe("English catalogue", () => {
  it("has a title (<= 60) and reason (<= 140) for every template (AC2)", () => {
    for (const t of TASK_TEMPLATES) {
      const title = en[`task.${t.key}.title`];
      const reason = en[`task.${t.key}.reason`];
      expect(title, t.key).toBeTruthy();
      expect(reason, t.key).toBeTruthy();
      expect(title?.length ?? 0, t.key).toBeLessThanOrEqual(60);
      expect(reason?.length ?? 0, t.key).toBeLessThanOrEqual(140);
    }
  });

  it("contains no forbidden words, currency symbols or URLs (AC3)", () => {
    const forbidden = /course|class|tuition|visa|campus|professor|enrol|http|[$€£¥₹]/i;
    for (const [key, value] of Object.entries(en)) {
      expect(forbidden.test(value), `${key}: ${value}`).toBe(false);
    }
  });
});

describe("domainMessage", () => {
  it("falls back to en for an unknown locale and replaces variables", () => {
    expect(domainMessage("xx", "day.home.title")).toBe("Home");
    const original = en["day.home.title"];
    en["day.home.title"] = "Hello {name}, day {n}";
    try {
      expect(domainMessage("en", "day.home.title", { name: "Sam", n: 2 })).toBe("Hello Sam, day 2");
      expect(domainMessage("en", "day.home.title", { n: 2 })).toBe("Hello {name}, day 2");
    } finally {
      en["day.home.title"] = original!;
    }
  });

  it("returns the key when it is missing everywhere", () => {
    expect(domainMessage("en", "missing.key")).toBe("missing.key");
  });
});
