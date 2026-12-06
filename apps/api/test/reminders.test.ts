import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildContainer } from "../src/composition/container.js";
import { runReminderScan } from "../src/cron/reminders.js";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";

const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;
/** Toronto is UTC-4 in April: 15:00 UTC is 11:00 there. */
const at = (hourUtc: number, day = 18) => Date.UTC(2099, 3, day, hourUtc, 0);
const scan = (nowMs: number) =>
  runReminderScan(buildContainer(env, ctx, { clock: { now: () => nowMs } }), nowMs);

async function onboard(email: string, arrivalDate: string, arrivalTime: string | null = null) {
  const { cookie, userId } = await signInAs(email);
  const res = await exports.default.fetch(
    "http://example.com/api/v1/onboarding",
    authed(cookie, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...LEGAL_BODY,
        origin: "Delhi, India",
        destination: "Toronto, Canada",
        arrivalDate,
        arrivalTime,
        monthlyBudgetMinor: null,
        housingStatus: "SEARCHING",
        housingBudgetMinor: null,
        transportPrefs: ["PUBLIC_TRANSIT"],
      }),
    }),
  );
  expect(res.status).toBe(200);
  // The destination's time zone is looked up later by a background step; set it here.
  await env.DB.prepare("UPDATE relocation_profile SET destination_tz = ? WHERE user_id = ?")
    .bind("America/Toronto", userId)
    .run();
  return userId;
}

const keys = async (userId: string): Promise<string[]> =>
  (
    await env.DB.prepare("SELECT key FROM notification WHERE user_id = ? ORDER BY key")
      .bind(userId)
      .all<{ key: string }>()
  ).results.map((r) => r.key);
const checkedOn = async (userId: string) =>
  (
    await env.DB.prepare("SELECT reminder_checked_on AS d FROM profile WHERE user_id = ?")
      .bind(userId)
      .first<{ d: string | null }>()
  )?.d ?? null;

describe("reminder scan (S-R2-036)", () => {
  it("AC1: two days before landing at 11:00 local, one reminder is made and the day is marked", async () => {
    const userId = await onboard("r-2d@example.com", "2099-04-20");
    expect(await scan(at(15))).toBeGreaterThanOrEqual(1);
    expect(await keys(userId)).toEqual(["arrival_2d"]);
    expect(await checkedOn(userId)).toBe("2099-04-18");
  });

  it("AC2: a second scan the same day makes no second reminder", async () => {
    const userId = await onboard("r-twice@example.com", "2099-04-20");
    await scan(at(15));
    await scan(at(16));
    expect(await keys(userId)).toEqual(["arrival_2d"]);
  });

  it("AC3: at 07:00 local nothing is made and the person is not marked", async () => {
    const userId = await onboard("r-early@example.com", "2099-04-20");
    await scan(at(11)); // 07:00 in Toronto
    expect(await keys(userId)).toEqual([]);
    expect(await checkedOn(userId)).toBeNull();
    await scan(at(15)); // 11:00: now it is time
    expect(await keys(userId)).toEqual(["arrival_2d"]);
  });

  it("a late landing is not marked checked in the morning, so its evening reminder still comes", async () => {
    const userId = await onboard("r-late@example.com", "2099-04-18", "23:30");
    await scan(at(14)); // 10:00 local: not due yet
    expect(await keys(userId)).toEqual([]);
    expect(await checkedOn(userId)).toBeNull();
    await scan(at(0, 19)); // 20:00 local on the 18th
    expect(await keys(userId)).toEqual(["arrival_day"]);
  });

  it("AC4: a scan looks at no more than 40 people", async () => {
    for (let i = 0; i < 45; i += 1) await onboard(`r-many-${String(i)}@example.com`, "2099-04-21");
    const before =
      (
        await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM profile WHERE reminder_checked_on IS NOT NULL",
        ).first<{
          n: number;
        }>()
      )?.n ?? 0;
    await scan(at(15));
    const after =
      (
        await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM profile WHERE reminder_checked_on IS NOT NULL",
        ).first<{
          n: number;
        }>()
      )?.n ?? 0;
    expect(after - before).toBeLessThanOrEqual(40);
    expect(after - before).toBeGreaterThan(0);
  });

  it("people who landed more than ten days ago or arrive far ahead are left alone", async () => {
    const far = await onboard("r-far@example.com", "2099-06-30");
    const gone = await onboard("r-gone@example.com", "2099-04-01");
    await scan(at(15));
    expect(await keys(far)).toEqual([]);
    expect(await keys(gone)).toEqual([]);
    expect(await checkedOn(far)).toBeNull();
  });
});
