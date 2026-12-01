import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../../config/env.js";
import { ForbiddenError } from "../../shared/errors.js";
import type { AppBindings } from "../bindings.js";

/** Exact values from 06_DATA_AND_AUTH.md §13. Keep in sync with `apps/web/public/_headers`. */
export const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://*.ingest.sentry.io https://*.ingest.de.sentry.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://accounts.google.com";

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Content-Security-Policy": CONTENT_SECURITY_POLICY,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Sets the security headers on every response, and `Cache-Control: private, no-store` on `/api/*`. */
export function securityHeaders(env: AppEnv): MiddlewareHandler<AppBindings> {
  void env; // the header set does not vary by environment today
  return async (c, next) => {
    await next();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      c.res.headers.set(name, value);
    }
    if (c.req.path.startsWith("/api/")) {
      c.res.headers.set("Cache-Control", "private, no-store");
    }
  };
}

/**
 * CSRF guard for cookie-authenticated writes on `/api/v1/*`: the `Origin` must be `APP_BASE_URL`.
 * Requests without a cookie, or with an `Authorization` header, pass. `/api/auth/*` is Better Auth's.
 */
export function originCheck(env: AppEnv): MiddlewareHandler<AppBindings> {
  const allowed = new URL(env.APP_BASE_URL).origin;
  return async (c, next) => {
    const req = c.req;
    if (
      !SAFE_METHODS.has(req.method) &&
      req.path.startsWith("/api/v1/") &&
      req.header("cookie") !== undefined &&
      req.header("authorization") === undefined &&
      req.header("origin") !== allowed
    ) {
      throw new ForbiddenError("Cross-site request blocked");
    }
    await next();
  };
}
