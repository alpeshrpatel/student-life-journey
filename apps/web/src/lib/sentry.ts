import * as Sentry from "@sentry/react";

const REQUEST_FIELDS = ["data", "cookies", "query_string"];
const HEADERS = new Set(["authorization", "cookie", "referer"]);
const EXTRA_KEYS = new Set(["message", "content", "prompt", "email", "body"]);

function without(
  record: Record<string, unknown>,
  dropped: (name: string) => boolean,
): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).filter(([name]) => !dropped(name)));
}

/** Removes personal data from an event before it leaves the process (ADR-0021). */
export function scrubEvent<
  T extends {
    request?: Record<string, unknown>;
    user?: unknown;
    extra?: Record<string, unknown>;
  },
>(event: T): T {
  const clean: T = { ...event };
  delete clean.user;
  if (clean.request !== undefined) {
    const request = without(clean.request, (name) => REQUEST_FIELDS.includes(name));
    // A query string in the URL carries the same data (the sign-in callback has the OAuth code).
    if (typeof request.url === "string") request.url = request.url.split("?")[0];
    if (typeof request.headers === "object" && request.headers !== null) {
      request.headers = without(request.headers as Record<string, unknown>, (name) =>
        HEADERS.has(name.toLowerCase()),
      );
    }
    clean.request = request;
  }
  if (clean.extra !== undefined) {
    clean.extra = without(clean.extra, (name) => EXTRA_KEYS.has(name.toLowerCase()));
  }
  return clean;
}

/**
 * Starts error tracking. Without `VITE_SENTRY_DSN` (local development, tests) nothing is sent.
 * Version 11 collects request data by default, so every category is switched off here.
 */
export function initSentry(): void {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_VERSION,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
    },
    // Breadcrumbs repeat visited URLs, clicks and console lines.
    maxBreadcrumbs: 0,
    tracesSampleRate: 0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    beforeSend: ({ request, ...event }) =>
      scrubEvent({ ...event, ...(request === undefined ? {} : { request: { ...request } }) }),
  });
}
