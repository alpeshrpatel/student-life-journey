/**
 * Sends an error to Sentry. The SDK is loaded on demand so it stays out of the first-load bundle
 * (the 200 kB budget); an error before it arrives simply waits for the import.
 */
export function reportError(error: unknown): void {
  void import("@sentry/react").then((Sentry) => Sentry.captureException(error));
}

/** Sends a tagged warning to Sentry (for "this must never happen" checks that do not crash). */
export function reportWarning(message: string, tag: string): void {
  void import("@sentry/react").then((Sentry) =>
    Sentry.captureMessage(message, { level: "warning", tags: { kind: tag } }),
  );
}
