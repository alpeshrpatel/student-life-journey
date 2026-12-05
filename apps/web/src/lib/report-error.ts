/**
 * Sends an error to Sentry. The SDK is loaded on demand so it stays out of the first-load bundle
 * (the 200 kB budget); an error before it arrives simply waits for the import.
 */
export function reportError(error: unknown): void {
  void import("@sentry/react").then((Sentry) => Sentry.captureException(error));
}
