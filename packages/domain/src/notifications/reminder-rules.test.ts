import { describe, expect, it } from "vitest";
import {
  type ReminderInput,
  REMINDER_KEYS,
  dueReminder,
  insideSendingWindow,
} from "./reminder-rules.js";

/** 2026-06-10 at `hh:mm` in Phoenix (UTC-7, no daylight saving). */
const phoenix = (day: number, hh: number, mm = 0): number => Date.UTC(2026, 5, day, hh + 7, mm);

const base = (over: Partial<ReminderInput> = {}): ReminderInput => ({
  nowMs: phoenix(10, 9, 30),
  timeZone: "America/Phoenix",
  arrivalDate: "2026-06-17",
  arrivalTime: "15:40",
  openTasks: [{ phase: "BEFORE_ARRIVAL", priority: "HIGH" }],
  firstWeek: { done: 0, total: 6 },
  alreadySent: [],
  locale: "en",
  ...over,
});

describe("reminder rules (S-R2-035)", () => {
  it("AC1: seven days out at 09:30 with an open high task, arrival_7d is due; without one, nothing", () => {
    expect(dueReminder(base())?.key).toBe("arrival_7d");
    expect(
      dueReminder(base({ openTasks: [{ phase: "BEFORE_ARRIVAL", priority: "LOW" }] })),
    ).toBeNull();
    expect(dueReminder(base({ openTasks: [] }))).toBeNull();
  });

  it("AC2: arrival day waits for 09:00 local", () => {
    const arrival = { arrivalDate: "2026-06-10", arrivalTime: null } as const;
    expect(dueReminder(base({ ...arrival, nowMs: phoenix(10, 8, 59) }))).toBeNull();
    expect(dueReminder(base({ ...arrival, nowMs: phoenix(10, 9, 0) }))?.key).toBe("arrival_day");
  });

  it("AC3: a late arrival is due two hours before landing, capped inside the window", () => {
    const late = { arrivalDate: "2026-06-10", arrivalTime: "23:30" } as const;
    expect(dueReminder(base({ ...late, nowMs: phoenix(10, 19, 59) }))).toBeNull();
    expect(dueReminder(base({ ...late, nowMs: phoenix(10, 20, 0) }))?.key).toBe("arrival_day");
    // A midday landing is not made earlier than 09:00.
    const noon = { arrivalDate: "2026-06-10", arrivalTime: "10:00" } as const;
    expect(dueReminder(base({ ...noon, nowMs: phoenix(10, 8, 30) }))).toBeNull();
    expect(dueReminder(base({ ...noon, nowMs: phoenix(10, 9, 0) }))?.key).toBe("arrival_day");
  });

  it("AC4: nothing in quiet hours", () => {
    expect(dueReminder(base({ nowMs: phoenix(10, 22, 0) }))).toBeNull();
    expect(dueReminder(base({ nowMs: phoenix(10, 7, 59) }))).toBeNull();
    expect(insideSendingWindow(phoenix(10, 20, 59), "America/Phoenix")).toBe(true);
    expect(insideSendingWindow(phoenix(10, 21, 0), "America/Phoenix")).toBe(false);
  });

  it("AC5: a sent key is skipped, and the next rule is considered", () => {
    const input = base({ arrivalDate: "2026-06-11" }); // one day out
    expect(dueReminder(input)?.key).toBe("arrival_2d");
    expect(dueReminder({ ...input, alreadySent: ["arrival_2d"] })).toBeNull();
  });

  it("covers the after-arrival reminders", () => {
    expect(dueReminder(base({ arrivalDate: "2026-06-07", nowMs: phoenix(10, 10) }))?.key).toBe(
      "day_3",
    );
    expect(
      dueReminder(
        base({
          arrivalDate: "2026-06-07",
          nowMs: phoenix(10, 10),
          firstWeek: { done: 3, total: 6 },
        }),
      ),
    ).toBeNull();
    expect(dueReminder(base({ arrivalDate: "2026-06-02", nowMs: phoenix(10, 10) }))?.key).toBe(
      "week_1",
    );
    expect(dueReminder(base({ arrivalDate: "2026-05-25", nowMs: phoenix(10, 10) }))).toBeNull();
  });

  it("AC6: no reminder text has a digit other than in 24, a currency sign or a placeholder", () => {
    for (const key of REMINDER_KEYS) {
      const input = base();
      // Reach each key through a date that makes it due.
      const dates: Record<string, Partial<ReminderInput>> = {
        arrival_7d: {},
        arrival_2d: { arrivalDate: "2026-06-12" },
        arrival_day: { arrivalDate: "2026-06-10", arrivalTime: null },
        day_3: { arrivalDate: "2026-06-07" },
        week_1: { arrivalDate: "2026-06-02" },
      };
      const reminder = dueReminder({ ...input, ...dates[key], nowMs: phoenix(10, 10) });
      expect(reminder?.key, key).toBe(key);
      const text = `${reminder?.title ?? ""} ${reminder?.body ?? ""}`;
      expect(text.replace(/24/g, "")).not.toMatch(/\d|[$€£]|\{/);
      expect(reminder?.actionUrl.startsWith("/")).toBe(true);
    }
  });

  it("AC7: the same input gives the same output", () => {
    expect(dueReminder(base())).toEqual(dueReminder(base()));
  });

  it("falls back to UTC for an unknown or missing time zone", () => {
    expect(dueReminder(base({ timeZone: null, nowMs: Date.UTC(2026, 5, 10, 9, 30) }))?.key).toBe(
      "arrival_7d",
    );
    expect(
      dueReminder(base({ timeZone: "Nowhere/Land", nowMs: Date.UTC(2026, 5, 10, 9, 30) }))?.key,
    ).toBe("arrival_7d");
  });
});
