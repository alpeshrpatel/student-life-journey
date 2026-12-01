import * as Sentry from "@sentry/react";
import { describe, expect, it } from "vitest";
import { initSentry, scrubEvent } from "./sentry.js";

describe("web error tracking", () => {
  it("AC2: removes request data, the OAuth code, the referrer, the user and sensitive extras", () => {
    const scrubbed = scrubEvent({
      user: { email: "alex@example.com" },
      request: {
        url: "https://example.com/signin?code=secret",
        data: "d",
        cookies: "c",
        query_string: "code=secret",
        headers: { Referer: "https://example.com/?code=secret", "User-Agent": "test" },
      },
      extra: { email: "alex@example.com", body: "b", count: 2 },
    });
    expect(scrubbed).toEqual({
      request: { url: "https://example.com/signin", headers: { "User-Agent": "test" } },
      extra: { count: 2 },
    });
  });

  it("AC4: without a DSN it starts and sends nothing", () => {
    expect(() => initSentry()).not.toThrow();
    expect(Sentry.getClient()?.getDsn()).toBeUndefined();
    expect(() => Sentry.captureException(new Error("local"))).not.toThrow();
  });
});
