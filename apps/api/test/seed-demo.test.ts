import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { TEST_SUPPORT_TOKEN } from "./helpers/auth.js";
import { req } from "./helpers/request.js";

const post = (email: string, token: string | null = TEST_SUPPORT_TOKEN): RequestInit => ({
  method: "POST",
  headers: {
    "content-type": "application/json",
    ...(token === null ? {} : { "x-test-support-token": token }),
  },
  body: JSON.stringify({ email }),
});
const sources = import.meta.glob<string>("../src/dev/demo-data.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});
const URL_ = "http://example.com/api/test/seed-demo";

async function rows(email: string) {
  const one = async (sql: string) =>
    (await env.DB.prepare(sql).bind(email).first<{ n: number }>())?.n;
  const base = "FROM {t} x JOIN user u ON u.id = x.user_id WHERE u.email = ?";
  return {
    tasks: await one(`SELECT COUNT(*) AS n ${base.replace("{t}", "task")}`),
    done: await one(`SELECT COUNT(*) AS n ${base.replace("{t}", "task")} AND x.status = 'DONE'`),
    mine: await one(`SELECT COUNT(*) AS n ${base.replace("{t}", "task")} AND x.source = 'USER'`),
    options: await one(`SELECT COUNT(*) AS n ${base.replace("{t}", "housing_option")}`),
    places: await one(`SELECT COUNT(*) AS n ${base.replace("{t}", "saved_place")}`),
  };
}

describe("POST /api/test/seed-demo (S-R1-092)", () => {
  it("AC1: the demo mover gets a plan, two finished tasks, one own task and two options", async () => {
    const res = await exports.default.fetch(URL_, post("seed-ac1@example.test"));
    expect(res.status).toBe(200);
    expect(res.headers.getSetCookie().length).toBeGreaterThan(0);
    const body = await res.json<{ userId: string; counts: Record<string, number> }>();
    expect(body.counts.options).toBe(2);
    const r = await rows("seed-ac1@example.test");
    expect(r.tasks).toBeGreaterThan(5);
    expect(r.done).toBe(2);
    expect(r.mine).toBe(1);
    expect(r.options).toBe(2);
    expect(r.places).toBe(1);
  });

  it("AC2: running it twice changes no counts", async () => {
    await exports.default.fetch(URL_, post("seed-ac2@example.test"));
    const first = await rows("seed-ac2@example.test");
    const again = await exports.default.fetch(URL_, post("seed-ac2@example.test"));
    expect(again.status).toBe(200);
    expect(await rows("seed-ac2@example.test")).toEqual(first);
  });

  it("the default email is alex@example.test", async () => {
    const res = await exports.default.fetch(URL_, {
      method: "POST",
      headers: { "content-type": "application/json", "x-test-support-token": TEST_SUPPORT_TOKEN },
      body: "{}",
    });
    expect(res.status).toBe(200);
    expect((await rows("alex@example.test")).options).toBe(2);
  });

  it("AC3: preview and production do not know the route (404)", async () => {
    for (const ENVIRONMENT of ["production", "preview"]) {
      const res = await req(buildApp(), URL_, post("seed-ac3@example.test"), {
        ENVIRONMENT,
        APP_BASE_URL: "https://app.example.com",
        BETTER_AUTH_SECRET: "a-production-secret-that-is-long-enough-000",
        GOOGLE_CLIENT_ID: "id",
        GOOGLE_CLIENT_SECRET: "secret",
        TEST_SUPPORT_TOKEN: "",
      });
      expect(res.status).toBe(404);
    }
  });

  it("AC4: a wrong or missing token is 404, not 403", async () => {
    expect((await exports.default.fetch(URL_, post("seed-ac4@example.test", "wrong"))).status).toBe(
      404,
    );
    expect((await exports.default.fetch(URL_, post("seed-ac4@example.test", null))).status).toBe(
      404,
    );
  });

  it("AC5: demo-data.ts imports no repository and no Drizzle table", () => {
    const source = Object.values(sources)[0] ?? "";
    expect(source).toContain("seedDemoUser");
    const imports = source.match(/^import .*$/gm) ?? [];
    for (const line of imports) {
      expect(line).not.toMatch(/repositor|drizzle|schema|infra\/db/i);
    }
  });
});
