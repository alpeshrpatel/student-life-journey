/** The deployed app (`APP_BASE_URL` in apps/api/wrangler.jsonc). */
const PRODUCTION_APP_URL = "https://slj-production.amargajananmohite200.workers.dev";

/**
 * A link into the app. The page links to `/signin`, not `/`: signed-in visitors are redirected to
 * their dashboard, and it keeps working once the app sends signed-out visitors on `/` to this site.
 */
export function appLink(path: `/${string}`): string {
  // CI passes an empty string when the repository variable is not set.
  const configured = import.meta.env.PUBLIC_APP_URL ?? "";
  const fallback = import.meta.env.DEV ? "http://localhost:5173" : PRODUCTION_APP_URL;
  const base = configured === "" ? fallback : configured;
  return `${base.replace(/\/+$/, "")}${path}`;
}
