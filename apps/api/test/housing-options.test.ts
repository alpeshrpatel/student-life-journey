import { HousingOptionListResponseSchema, HousingOptionSchema } from "@slj/contracts";
import { RISK_WARNING } from "@slj/domain";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";

const PROFILE = {
  origin: "Chicago",
  destination: "Phoenix",
  arrivalDate: "2099-11-16",
  arrivalTime: "15:40",
  monthlyBudgetMinor: 240000,
  housingStatus: "SEARCHING",
  housingBudgetMinor: 125000,
  transportPrefs: ["PUBLIC_TRANSIT"],
};
/** Monthly total 134000. */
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

const call = (cookie: string, method: string, path: string, body?: unknown, extra = {}) =>
  exports.default.fetch(
    `http://example.com${path}`,
    authed(cookie, {
      method,
      headers: { "content-type": "application/json", ...extra },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );

async function onboarded(email: string): Promise<{ cookie: string; userId: string }> {
  const user = await signInAs(email);
  const res = await call(user.cookie, "PUT", "/api/v1/onboarding", {
    ...LEGAL_BODY,
    ...PROFILE,
  });
  expect(res.status).toBe(200);
  return user;
}

const save = (cookie: string, body: Record<string, unknown> = {}) =>
  call(cookie, "POST", "/api/v1/housing/options", { label: "Elm St", inputs: INPUTS, ...body });
const list = async (cookie: string) =>
  HousingOptionListResponseSchema.parse(
    await (await call(cookie, "GET", "/api/v1/housing/options")).json(),
  );
const rows = async (userId: string) =>
  (
    await env.DB.prepare("SELECT * FROM housing_option WHERE user_id = ?").bind(userId).all<{
      archived_at: number | null;
      verdict: string;
      monthly_total_minor: number;
    }>()
  ).results;

describe("housing options API (S-R1-024)", () => {
  it("saves an option and lists it newest first with its verdict", async () => {
    const { cookie, userId } = await onboarded("opt-save@example.com");
    const res = await save(cookie, { label: "First" });
    expect(res.status).toBe(201);
    const first = HousingOptionSchema.parse(await res.json());
    expect(first.evaluation.monthly.totalMinor).toBe(134000);
    await save(cookie, { label: "Second" });
    const { options, housingBudgetMinor } = await list(cookie);
    expect(housingBudgetMinor).toBe(125000);
    expect(options.map((o) => o.label)).toEqual(["Second", "First"]);
    const stored = await rows(userId);
    expect(stored[0]?.monthly_total_minor).toBe(134000);
  });

  it("AC1: the verdict follows the current budget, not the one at save time", async () => {
    const { cookie, userId } = await onboarded("opt-ac1@example.com");
    await save(cookie);
    const before = (await list(cookie)).options[0];
    expect(before?.evaluation.verdict).toBe("TIGHT");
    const patch = await call(cookie, "PATCH", "/api/v1/relocation", { housingBudgetMinor: 140000 });
    expect(patch.status).toBe(200);
    expect((await list(cookie)).options[0]?.evaluation.verdict).toBe("COMPATIBLE");
    // The stored snapshot is the verdict at save time.
    expect((await rows(userId))[0]?.verdict).toBe("TIGHT");
  });

  it("AC2: an eleventh option is 409 and ten rows remain", async () => {
    const { cookie, userId } = await onboarded("opt-ac2@example.com");
    for (let i = 0; i < 10; i++)
      expect((await save(cookie, { label: `Place ${i}` })).status).toBe(201);
    const res = await save(cookie, { label: "One too many" });
    expect(res.status).toBe(409);
    const body: { error: { code: string; message: string } } = await res.json();
    expect(body.error.code).toBe("CONFLICT");
    expect(body.error.message).toBe("You can keep up to 10 options. Remove one first.");
    expect(await rows(userId)).toHaveLength(10);
  });

  it("an archived option frees a slot", async () => {
    const { cookie } = await onboarded("opt-slot@example.com");
    const ids: string[] = [];
    for (let i = 0; i < 10; i++) {
      ids.push(HousingOptionSchema.parse(await (await save(cookie, { label: `P${i}` })).json()).id);
    }
    expect((await call(cookie, "DELETE", `/api/v1/housing/options/${ids[0]}`)).status).toBe(204);
    expect((await save(cookie, { label: "Fits now" })).status).toBe(201);
  });

  it("AC3: DELETE hides the option and keeps the row with archived_at set", async () => {
    const { cookie, userId } = await onboarded("opt-ac3@example.com");
    const option = HousingOptionSchema.parse(await (await save(cookie)).json());
    expect((await call(cookie, "DELETE", `/api/v1/housing/options/${option.id}`)).status).toBe(204);
    expect((await list(cookie)).options).toEqual([]);
    const stored = await rows(userId);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.archived_at).toBeGreaterThan(0);
    expect((await call(cookie, "DELETE", `/api/v1/housing/options/${option.id}`)).status).toBe(404);
  });

  it("AC4: another user's option is 404 for PATCH and DELETE and stays untouched", async () => {
    const a = await onboarded("opt-a@example.com");
    const b = await onboarded("opt-b@example.com");
    const option = HousingOptionSchema.parse(await (await save(a.cookie)).json());
    const path = `/api/v1/housing/options/${option.id}`;
    expect((await call(b.cookie, "PATCH", path, { label: "Mine now" })).status).toBe(404);
    expect((await call(b.cookie, "DELETE", path)).status).toBe(404);
    const [mine] = (await list(a.cookie)).options;
    expect(mine?.label).toBe("Elm St");
    expect((await list(b.cookie)).options).toEqual([]);
  });

  it("AC5: inputs in another currency than the profile's are 422", async () => {
    const { cookie, userId } = await onboarded("opt-ac5@example.com");
    const res = await save(cookie, { inputs: { ...INPUTS, currency: "EUR" } });
    expect(res.status).toBe(422);
    expect(await rows(userId)).toHaveLength(0);
  });

  it("after the profile currency changes, options are saved in the new currency", async () => {
    const { cookie } = await onboarded("opt-eur@example.com");
    await call(cookie, "PATCH", "/api/v1/me", { currency: "EUR" });
    expect((await save(cookie)).status).toBe(422);
    expect((await save(cookie, { inputs: { ...INPUTS, currency: "EUR" } })).status).toBe(201);
    const evaluate = await call(cookie, "POST", "/api/v1/housing/evaluate", {
      inputs: { ...INPUTS, currency: "EUR" },
    });
    expect(evaluate.status).toBe(200);
  });

  it("PATCH changes the label and numbers and re-evaluates", async () => {
    const { cookie } = await onboarded("opt-patch@example.com");
    const option = HousingOptionSchema.parse(await (await save(cookie)).json());
    const res = await call(cookie, "PATCH", `/api/v1/housing/options/${option.id}`, {
      label: "Cheaper",
      inputs: { ...INPUTS, rent: 80000 },
    });
    expect(res.status).toBe(200);
    const updated = HousingOptionSchema.parse(await res.json());
    expect(updated.label).toBe("Cheaper");
    expect(updated.evaluation.monthly.totalMinor).toBe(104000);
    expect((await call(cookie, "PATCH", `/api/v1/housing/options/${option.id}`, {})).status).toBe(
      422,
    );
  });

  it("risk keys are stored and returned with the mandated warning", async () => {
    const { cookie } = await onboarded("opt-risk@example.com");
    const res = await save(cookie, { riskKeys: ["UNTRACEABLE_PAYMENT"] });
    const option = HousingOptionSchema.parse(await res.json());
    expect(option.riskKeys).toEqual(["UNTRACEABLE_PAYMENT"]);
    expect(option.evaluation.riskWarning).toBe(RISK_WARNING);
    expect((await list(cookie)).options[0]?.evaluation.riskWarning).toBe(RISK_WARNING);
  });

  it("the same Idempotency-Key saves once", async () => {
    const { cookie, userId } = await onboarded("opt-idem@example.com");
    const key = { "idempotency-key": crypto.randomUUID() };
    const one = await call(
      cookie,
      "POST",
      "/api/v1/housing/options",
      { label: "X", inputs: INPUTS },
      key,
    );
    const two = await call(
      cookie,
      "POST",
      "/api/v1/housing/options",
      { label: "X", inputs: INPUTS },
      key,
    );
    expect(one.status).toBe(201);
    expect(two.status).toBe(201);
    expect(await rows(userId)).toHaveLength(1);
  });

  it("needs onboarding first", async () => {
    const { cookie } = await signInAs("opt-new@example.com");
    expect((await call(cookie, "GET", "/api/v1/housing/options")).status).toBe(409);
    expect((await save(cookie)).status).toBe(409);
  });

  it("AC6: every route uses at most 3 database calls", async () => {
    const { cookie } = await onboarded("opt-calls@example.com");
    const created = await save(cookie);
    expectDbCalls(created, 3);
    const option = HousingOptionSchema.parse(await created.json());
    expectDbCalls(await call(cookie, "GET", "/api/v1/housing/options"), 3);
    expectDbCalls(
      await call(cookie, "PATCH", `/api/v1/housing/options/${option.id}`, { label: "Renamed" }),
      3,
    );
    expectDbCalls(await call(cookie, "DELETE", `/api/v1/housing/options/${option.id}`), 3);
  });
});
