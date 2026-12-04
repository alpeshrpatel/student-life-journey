import { UserContextSchema } from "@slj/ai";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDb } from "../src/infra/db/client.js";
import { DrizzleUserContextReader } from "../src/infra/db/repositories/user-context-reader.js";
import { toUserContext, UserContextService } from "../src/modules/planning/user-context-service.js";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";

const PROFILE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2026-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};
const INPUTS = {
  currency: "USD",
  rent: 110000,
  utilities: 9000,
  internet: 5000,
  transportation: 7000,
  laundry: 3000,
  recurringFees: 0,
  deposit: 110000,
  applicationFee: 5000,
  connectivitySetup: 4000,
  furnitureSetup: 30000,
  initialGroceries: 12000,
  transportationSetup: 6000,
};
const call = (cookie: string, method: string, path: string, body: unknown) =>
  exports.default.fetch(
    `http://example.com${path}`,
    authed(cookie, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

describe("toUserContext (S-R1-045)", () => {
  it("AC5: the demo user's snapshot parses, with redacted housing labels and capped tasks", async () => {
    const user = await signInAs("ctx-demo@example.com", "Alex");
    expect(
      (await call(user.cookie, "PUT", "/api/v1/onboarding", { ...LEGAL_BODY, ...PROFILE })).status,
    ).toBe(200);
    expect(
      (
        await call(user.cookie, "POST", "/api/v1/housing/options", {
          label: "Call bob@example.com",
          inputs: INPUTS,
        })
      ).status,
    ).toBe(201);

    const service = new UserContextService(new DrizzleUserContextReader(createDb(env.DB)), {
      now: () => Date.UTC(2026, 10, 4, 9, 0),
    });
    const snapshot = await service.load({
      id: user.userId,
      email: "ctx-demo@example.com",
      name: "Alex",
      image: null,
    });
    const context = UserContextSchema.parse(toUserContext(snapshot));

    expect(context.userId).toBe(user.userId);
    expect(context.relocation.destination).toBe("Phoenix");
    expect(context.journey).toMatchObject({ phase: "PRE_ARRIVAL", daysUntilArrival: 12 });
    expect(context.tasks.top).toHaveLength(5);
    expect(context.tasks.open.length).toBeLessThanOrEqual(40);
    expect(context.tasks.open.length).toBeGreaterThan(5);
    expect(context.housing.options).toEqual([
      expect.objectContaining({
        label: "Call [redacted]",
        monthlyTotalMinor: 134000,
        verdict: "TIGHT",
        riskCount: 0,
      }),
    ]);
    // The snapshot never carries the name or email into the context.
    expect(JSON.stringify(context)).not.toContain("Alex");
    expect(JSON.stringify(context)).not.toContain("ctx-demo@example.com");
  });
});
