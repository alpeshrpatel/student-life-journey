import { HealthResponseSchema } from "@slj/contracts";
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import pkg from "../package.json";
import { buildApp } from "../src/app.js";
import { req } from "./helpers/request.js";

describe("GET /api/v1/health", () => {
  it("returns ok and matches the contract", async () => {
    const res = await exports.default.fetch("http://example.com/api/v1/health");
    expect(res.status).toBe(200);
    const body = HealthResponseSchema.parse(await res.json());
    expect(body.status).toBe("ok");
  });

  it("reports the package version when APP_VERSION is not set", async () => {
    const res = await exports.default.fetch("http://example.com/api/v1/health");
    expect(HealthResponseSchema.parse(await res.json()).version).toBe(pkg.version);
  });

  it("reports APP_VERSION when the deploy sets it", async () => {
    const res = await req(buildApp(), "/api/v1/health", undefined, { APP_VERSION: "abc1234" });
    expect(HealthResponseSchema.parse(await res.json()).version).toBe("abc1234");
  });

  it("unknown route is 404", async () => {
    const res = await exports.default.fetch("http://example.com/api/v1/nope");
    expect(res.status).toBe(404);
  });
});
