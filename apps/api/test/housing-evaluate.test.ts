import { EvaluateHousingResponseSchema } from "@slj/contracts";
import { RISK_WARNING } from "@slj/domain";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls, LEGAL_BODY } from "./helpers/db.js";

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

const call = (path: string, init?: RequestInit) =>
  exports.default.fetch(`http://example.com${path}`, init);

const json = (cookie: string, method: string, path: string, body: unknown) =>
  call(
    path,
    authed(cookie, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

async function onboarded(email: string, overrides: Record<string, unknown> = {}): Promise<string> {
  const { cookie } = await signInAs(email);
  const res = await json(cookie, "PUT", "/api/v1/onboarding", {
    ...LEGAL_BODY,
    ...PROFILE,
    ...overrides,
  });
  expect(res.status).toBe(200);
  return cookie;
}

const evaluate = (cookie: string, body: unknown) =>
  json(cookie, "POST", "/api/v1/housing/evaluate", body);

/** Total rows across every application table (excluding SQLite and migration bookkeeping). */
async function totalRows(): Promise<number> {
  const tables = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'",
  ).all<{ name: string }>();
  let total = 0;
  for (const { name } of tables.results) {
    const row = await env.DB.prepare(`SELECT count(*) AS n FROM "${name}"`).first<{ n: number }>();
    total += row?.n ?? 0;
  }
  return total;
}

describe("POST /api/v1/housing/evaluate", () => {
  it("AC1 + AC5: the example request gives the example numbers within 2 DB calls", async () => {
    const cookie = await onboarded("hev-ac1@example.com");
    const res = await evaluate(cookie, { inputs: INPUTS, riskKeys: ["NO_WRITTEN_LEASE"] });
    expect(res.status).toBe(200);
    expectDbCalls(res, 2);
    const body = EvaluateHousingResponseSchema.parse(await res.json());
    expect(body.evaluation.monthly.totalMinor).toBe(134000);
    expect(body.evaluation.moveIn.totalMinor).toBe(277000);
    expect(body.evaluation.verdict).toBe("TIGHT");
    expect(body.evaluation.riskWarning).toBe(RISK_WARNING);
    expect(body.explanation).toBeNull();
  });

  it("AC2: a risk key adds the mandated warning and leaves the verdict alone", async () => {
    const cookie = await onboarded("hev-ac2@example.com");
    const plain = EvaluateHousingResponseSchema.parse(
      await (await evaluate(cookie, { inputs: INPUTS })).json(),
    );
    const risky = EvaluateHousingResponseSchema.parse(
      await (await evaluate(cookie, { inputs: INPUTS, riskKeys: ["PAY_BEFORE_VIEWING"] })).json(),
    );
    expect(plain.evaluation.riskWarning).toBeNull();
    expect(risky.evaluation.riskWarning).toBe(RISK_WARNING);
    expect(risky.evaluation.verdict).toBe(plain.evaluation.verdict);
    expect(risky.evaluation.flags).toEqual(plain.evaluation.flags);
  });

  it("AC3: negative or fractional rent is 422 with the field path", async () => {
    const cookie = await onboarded("hev-ac3@example.com");
    for (const rent of [-1, 10.5]) {
      const res = await evaluate(cookie, { inputs: { ...INPUTS, rent } });
      expect(res.status).toBe(422);
      const body: { error: { code: string; details: { issues: { path: string }[] } } } =
        await res.json();
      expect(body.error.code).toBe("VALIDATION_FAILED");
      expect(body.error.details.issues.map((issue) => issue.path)).toContain("inputs.rent");
    }
  });

  it("AC4: writes nothing to any table", async () => {
    const cookie = await onboarded("hev-ac4@example.com");
    const before = await totalRows();
    const res = await evaluate(cookie, { inputs: INPUTS, riskKeys: ["NO_WRITTEN_LEASE"] });
    expect(res.status).toBe(200);
    expect(await totalRows()).toBe(before);
  });

  it("UNKNOWN without a housing budget", async () => {
    const cookie = await onboarded("hev-secured@example.com", {
      housingStatus: "SECURED",
      housingBudgetMinor: null,
    });
    const body = EvaluateHousingResponseSchema.parse(
      await (await evaluate(cookie, { inputs: INPUTS })).json(),
    );
    expect(body.evaluation.verdict).toBe("UNKNOWN");
    expect(body.evaluation.budgetUsedPct).toBeNull();
  });

  it("all zeros give totals 0 and UTILITIES_ZERO", async () => {
    const cookie = await onboarded("hev-zero@example.com");
    const zeros = Object.fromEntries(
      Object.entries(INPUTS).map(([key, value]) => [key, key === "currency" ? value : 0]),
    );
    const body = EvaluateHousingResponseSchema.parse(
      await (await evaluate(cookie, { inputs: zeros })).json(),
    );
    expect(body.evaluation.monthly.totalMinor).toBe(0);
    expect(body.evaluation.moveIn.totalMinor).toBe(0);
    expect(body.evaluation.flags).toContain("UTILITIES_ZERO");
  });

  it("currency mismatch → 422", async () => {
    const cookie = await onboarded("hev-eur@example.com");
    const res = await evaluate(cookie, { inputs: { ...INPUTS, currency: "EUR" } });
    expect(res.status).toBe(422);
  });

  it("before onboarding → ONBOARDING_REQUIRED", async () => {
    const { cookie } = await signInAs("hev-new@example.com");
    const res = await evaluate(cookie, { inputs: INPUTS });
    expect(res.status).toBe(409);
    const body: { error: { code: string } } = await res.json();
    expect(body.error.code).toBe("ONBOARDING_REQUIRED");
  });

  it("signed out → 401", async () => {
    const res = await call("/api/v1/housing/evaluate", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://localhost:5173" },
      body: JSON.stringify({ inputs: INPUTS }),
    });
    expect(res.status).toBe(401);
  });
});
