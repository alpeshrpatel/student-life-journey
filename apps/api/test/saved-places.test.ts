import { SavedPlaceSchema, SavedPlacesResponseSchema } from "@slj/contracts";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { authed, signInAs } from "./helpers/auth.js";
import { expectDbCalls } from "./helpers/db.js";

const place = (n: number, over: Record<string, unknown> = {}) => ({
  provider: "demo",
  externalId: `saved-${String(n)}`,
  name: `Place ${String(n)}`,
  category: "GROCERY",
  address: "1 Example Way",
  lat: 33.45,
  lng: -112.07,
  ...over,
});

const call = (cookie: string, method: string, path: string, body?: unknown) =>
  exports.default.fetch(
    `http://example.com/api/v1/places/saved${path}`,
    authed(cookie, {
      method,
      ...(body === undefined
        ? {}
        : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    }),
  );

describe("saved places (S-R1-030)", () => {
  it("AC1 and AC5: a saved place appears in the list, within 3 DB calls per route", async () => {
    const { cookie } = await signInAs("saved-ac1@example.com", "S");
    const created = await call(cookie, "POST", "", place(1));
    expect(created.status).toBe(201);
    expectDbCalls(created, 3);
    const saved = SavedPlaceSchema.parse(await created.json());
    const list = await call(cookie, "GET", "");
    expectDbCalls(list, 3);
    expect(SavedPlacesResponseSchema.parse(await list.json()).places.map((p) => p.id)).toEqual([
      saved.id,
    ]);
    const removed = await call(cookie, "DELETE", `/${saved.id}`);
    expect(removed.status).toBe(204);
    expectDbCalls(removed, 3);
  });

  it("AC2: saving the same place twice keeps one row and returns 200 with the same id", async () => {
    const { cookie } = await signInAs("saved-ac2@example.com", "S");
    const first = SavedPlaceSchema.parse(await (await call(cookie, "POST", "", place(2))).json());
    const again = await call(cookie, "POST", "", place(2));
    expect(again.status).toBe(200);
    expect(SavedPlaceSchema.parse(await again.json()).id).toBe(first.id);
    const rows = await env.DB.prepare("SELECT COUNT(*) AS n FROM saved_place WHERE id = ?")
      .bind(first.id)
      .first<{ n: number }>();
    expect(rows?.n).toBe(1);
  });

  it("AC3: another user cannot delete it: 404 and the row remains", async () => {
    const a = await signInAs("saved-a@example.com", "A");
    const b = await signInAs("saved-b@example.com", "B");
    const mine = SavedPlaceSchema.parse(await (await call(a.cookie, "POST", "", place(3))).json());
    expect((await call(b.cookie, "DELETE", `/${mine.id}`)).status).toBe(404);
    expect((await call(b.cookie, "DELETE", "/does-not-exist")).status).toBe(404);
    const list = SavedPlacesResponseSchema.parse(await (await call(a.cookie, "GET", "")).json());
    expect(list.places).toHaveLength(1);
    const theirs = SavedPlacesResponseSchema.parse(await (await call(b.cookie, "GET", "")).json());
    expect(theirs.places).toHaveLength(0);
  });

  it("AC4: an impossible latitude is 422", async () => {
    const { cookie } = await signInAs("saved-ac4@example.com", "S");
    expect((await call(cookie, "POST", "", place(4, { lat: 120 }))).status).toBe(422);
    expect((await call(cookie, "POST", "", place(4, { name: "   " }))).status).toBe(422);
  });

  it("the 51st place is 409", async () => {
    const { cookie } = await signInAs("saved-cap@example.com", "S");
    for (let n = 0; n < 50; n += 1) {
      expect((await call(cookie, "POST", "", place(100 + n))).status).toBe(201);
    }
    const over = await call(cookie, "POST", "", place(999));
    expect(over.status).toBe(409);
    // An already-saved place is still returned, even at the limit.
    expect((await call(cookie, "POST", "", place(100))).status).toBe(200);
  });

  it("needs sign-in", async () => {
    expect((await exports.default.fetch("http://example.com/api/v1/places/saved")).status).toBe(
      401,
    );
  });
});
