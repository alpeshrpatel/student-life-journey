import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createCoreToolRegistry, type PlaceSummary, type ToolContext } from "@slj/ai";
import { buildContainer } from "../src/composition/container.js";
import { createToolPorts } from "../src/infra/ai/tool-ports.js";
import { authed, signInAs } from "./helpers/auth.js";
import { LEGAL_BODY } from "./helpers/db.js";

const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as never;

async function onboarded(email: string, destination: string) {
  const { cookie } = await signInAs(email, "Tools");
  const res = await exports.default.fetch(
    "http://example.com/api/v1/onboarding",
    authed(cookie, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...LEGAL_BODY,
        origin: "Chicago",
        destination,
        arrivalDate: "2031-11-16",
        arrivalTime: "15:40",
        monthlyBudgetMinor: 240000,
        housingStatus: "SEARCHING",
        housingBudgetMinor: 125000,
        transportPrefs: ["PUBLIC_TRANSIT"],
      }),
    }),
  );
  expect(res.status).toBe(200);
  const container = buildContainer(env, ctx);
  await container.dispatcher.drain(20);
  const row = await env.DB.prepare("SELECT id, email, name, image FROM user WHERE email = ?")
    .bind(email)
    .first<{ id: string; email: string; name: string | null; image: string | null }>();
  if (row === null) throw new Error("no user");
  return { container, user: row };
}

async function toolContext(email: string, destination: string): Promise<ToolContext> {
  const { container, user } = await onboarded(email, destination);
  const ports = createToolPorts(container, user);
  const userContext = (
    await import("../src/modules/planning/user-context-service.js")
  ).toUserContext(await container.userContext.load(user));
  return { userId: user.id, userContext, ports, clock: { now: () => Date.now() } };
}

describe("tool ports (S-R1-047)", () => {
  it("places summaries carry source and fetchedAt", async () => {
    const c = await toolContext("toolports-ok@example.com", "Phoenix");
    const r = await createCoreToolRegistry().execute(
      { name: "searchEssentialPlaces", input: { category: "GROCERY" } },
      c,
    );
    expect(r.ok).toBe(true);
    const places = r.output as PlaceSummary[];
    expect(places.length).toBeGreaterThan(0);
    expect(places.length).toBeLessThanOrEqual(4);
    expect(places[0]).toMatchObject({ source: "Demo data", category: "GROCERY" });
    expect(typeof places[0]?.fetchedAt).toBe("string");
  });

  it("AC3: when the places service is not ok, the tool result is ok: false", async () => {
    // Atlantis has no coordinates, so the service answers no_location.
    const c = await toolContext("toolports-none@example.com", "Atlantis");
    const r = await createCoreToolRegistry().execute(
      { name: "searchEssentialPlaces", input: { category: "PHARMACY" } },
      c,
    );
    expect(r.ok).toBe(false);
    expect(r.error).toContain("places_no_location");
  });

  it("the other ports read the same data as the context", async () => {
    const c = await toolContext("toolports-read@example.com", "Phoenix");
    expect((await c.ports.listOpenTasks(c.userId)).length).toBeGreaterThan(0);
    expect((await c.ports.getTopPriorities(c.userId, 2)).length).toBeLessThanOrEqual(2);
    expect(await c.ports.listHousingOptions(c.userId)).toEqual([]);
  });
});
