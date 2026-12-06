import { TaskListResponseSchema } from "@slj/contracts";
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";

const MOVE = {
  origin: "Delhi, India",
  destination: "Toronto, Canada",
  arrivalDate: "2099-04-20",
  arrivalTime: "14:00",
  monthlyBudgetMinor: null,
  housingStatus: "SEARCHING",
  housingBudgetMinor: null,
  transportPrefs: ["PUBLIC_TRANSIT"],
};
const INTAKE = {
  purpose: "STUDY",
  work: "STUDENT",
  companions: "SOLO",
  takeoff: "3_6_MONTHS",
  fund: "UNDER_5K",
  arrivalEstimated: false,
};

const send = (cookie: string, method: string, path: string, body?: unknown) =>
  exports.default.fetch(
    `http://example.com${path}`,
    authed(cookie, {
      method,
      headers: { "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );

async function titles(email: string, extra: Record<string, unknown>): Promise<string[]> {
  const { cookie } = await signInAs(email);
  const put = await send(cookie, "PUT", "/api/v1/onboarding", { ...LEGAL_BODY, ...MOVE, ...extra });
  expect(put.status).toBe(200);
  const list = await send(cookie, "GET", "/api/v1/tasks?status=OPEN");
  return TaskListResponseSchema.parse(await list.json()).tasks.map((t) => t.title);
}

describe("the plan follows the start-flow answers", () => {
  it("a student on a tight budget gets campus and money steps", async () => {
    const got = await titles("intake-student@example.com", { intake: INTAKE });
    expect(got).toContain("Find your orientation dates and your campus address");
    expect(got).toContain("Write down your fixed costs for month one");
    expect(got).toContain("Set a time to check in with someone back home");
    expect(got).not.toContain("Do your commute once before your first day");
  });

  it("someone who skipped the questions gets the baseline plan only", async () => {
    const [withIntake, without] = [
      await titles("intake-a@example.com", { intake: INTAKE }),
      await titles("intake-b@example.com", {}),
    ];
    expect(without.length).toBeLessThan(withIntake.length);
    expect(without).not.toContain("Find your orientation dates and your campus address");
  });

  it("a person with a job waiting gets work steps instead", async () => {
    const got = await titles("intake-offer@example.com", {
      intake: { ...INTAKE, purpose: "WORK", work: "OFFER", fund: "15K_50K", companions: "PARTNER" },
    });
    expect(got).toContain("Do your commute once before your first day");
    expect(got).toContain("Agree who does what in the first week");
    expect(got).not.toContain("Find your orientation dates and your campus address");
    expect(got).not.toContain("Write down your fixed costs for month one");
  });
});
