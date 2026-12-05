/**
 * Pull request previews (ADR-0030) serve this Worker at `https://pr-<n>-<worker>.<subdomain>.workers.dev`,
 * a different origin from `APP_BASE_URL`. Without this the preview's guest sign-in and every write are
 * refused as cross-site, so the page cannot open. Only that exact shape, only when the app itself runs
 * on workers.dev, so a custom domain later never trusts these.
 */
export function previewOriginPattern(appBaseUrl: string): RegExp | null {
  const { protocol, host } = new URL(appBaseUrl);
  if (protocol !== "https:" || !host.endsWith(".workers.dev")) return null;
  return new RegExp(`^https://pr-\\d+-${host.replaceAll(".", "\\.")}$`);
}

/** The app's own origin, or one of its pull request previews. */
export function isAllowedOrigin(origin: string | undefined, appBaseUrl: string): boolean {
  if (origin === undefined) return false;
  if (origin === new URL(appBaseUrl).origin) return true;
  return previewOriginPattern(appBaseUrl)?.test(origin) ?? false;
}

/** Better Auth wildcard form of the same preview origins, or none. */
export function previewTrustedOrigins(appBaseUrl: string): string[] {
  return previewOriginPattern(appBaseUrl) === null
    ? []
    : [`https://pr-*-${new URL(appBaseUrl).host}`];
}
