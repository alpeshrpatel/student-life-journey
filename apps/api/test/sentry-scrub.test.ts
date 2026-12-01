import * as Sentry from "@sentry/cloudflare";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app.js";
import { toErrorResponse } from "../src/http/middleware/error-handler.js";
import { scrubEvent, sentryOptions } from "../src/infra/observability/sentry.js";
import { NotFoundError, ValidationError } from "../src/shared/errors.js";
import { req } from "./helpers/request.js";

vi.mock("@sentry/cloudflare", () => ({ captureException: vi.fn() }));

const capture = vi.mocked(Sentry.captureException);

const fakeEvent = () => ({
  message: "boom",
  user: { id: "u_1", email: "alex@example.com", ip_address: "203.0.113.7" },
  request: {
    method: "POST",
    url: "https://example.com/api/auth/callback/google?code=secret-code&state=s",
    data: { password: "hunter2" },
    cookies: { session: "abc" },
    query_string: "code=secret-code",
    headers: { Authorization: "Bearer t", cookie: "session=abc", "user-agent": "test" },
  },
  extra: { email: "alex@example.com", message: "m", content: "c", prompt: "p", body: "b", n: 1 },
});

describe("scrubEvent", () => {
  it("AC2: removes request data, cookies, credentials, the user and sensitive extras", () => {
    const scrubbed = scrubEvent(fakeEvent());
    expect(scrubbed).not.toHaveProperty("user");
    expect(scrubbed.request).toEqual({
      method: "POST",
      url: "https://example.com/api/auth/callback/google",
      headers: { "user-agent": "test" },
    });
    expect(scrubbed.extra).toEqual({ n: 1 });
    expect(JSON.stringify(scrubbed)).not.toMatch(/alex@example|secret-code|hunter2|abc|Bearer/);
  });

  it("keeps non-sensitive fields and leaves the input untouched", () => {
    const event = fakeEvent();
    const scrubbed = scrubEvent(event);
    expect(scrubbed.message).toBe("boom");
    expect(event.user.email).toBe("alex@example.com");
    expect(scrubEvent({ extra: { route: "/x" } })).toEqual({ extra: { route: "/x" } });
  });
});

describe("sentryOptions", () => {
  it("switches off personal data collection and tracing", () => {
    const options = sentryOptions({ ENVIRONMENT: "preview", APP_VERSION: "abc1234" });
    expect(options).toMatchObject({
      dsn: undefined,
      environment: "preview",
      release: "abc1234",
      tracesSampleRate: 0,
      maxBreadcrumbs: 0,
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
        stackFrameVariables: false,
      },
    });
  });
});

describe("error capture", () => {
  beforeEach(() => {
    capture.mockReset();
  });

  it("AC1: reports a server fault once with the request ID", () => {
    const error = new Error("kaput");
    expect(toErrorResponse(error, "req-1").status).toBe(500);
    expect(capture).toHaveBeenCalledTimes(1);
    expect(capture).toHaveBeenCalledWith(error, { tags: { requestId: "req-1" } });
  });

  it("AC3: reports nothing for 404 and 422", () => {
    expect(toErrorResponse(new NotFoundError("Route"), "req-2").status).toBe(404);
    expect(toErrorResponse(new ValidationError("bad", { issues: [] }), "req-3").status).toBe(422);
    expect(capture).not.toHaveBeenCalled();
  });

  it("still answers when reporting itself throws", () => {
    capture.mockImplementation(() => {
      throw new Error("sdk broke");
    });
    expect(toErrorResponse(new Error("kaput"), "req-4").status).toBe(500);
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it("health?boom=1 fails only in preview", async () => {
    const hosted = {
      ENVIRONMENT: "preview",
      BETTER_AUTH_SECRET: "x".repeat(40),
      GOOGLE_CLIENT_ID: "id",
      GOOGLE_CLIENT_SECRET: "secret",
      TEST_SUPPORT_TOKEN: "",
    };
    const preview = await req(buildApp(), "/api/v1/health?boom=1", undefined, hosted);
    expect(preview.status).toBe(500);
    expect(capture).toHaveBeenCalledTimes(1);
    for (const ENVIRONMENT of ["production", "test"]) {
      const res = await req(buildApp(), "/api/v1/health?boom=1", undefined, {
        ...hosted,
        ENVIRONMENT,
      });
      expect(res.status).toBe(200);
    }
    expect(capture).toHaveBeenCalledTimes(1);
  });
});
