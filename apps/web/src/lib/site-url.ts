/** The public landing page (`apps/site`). Override at build time with `VITE_SITE_URL`. */
export const DEFAULT_SITE_URL = "https://slj-site.landed.workers.dev";

// CI passes an empty string when the repository variable is not set.
const configured = import.meta.env.VITE_SITE_URL ?? "";
export const SITE_URL: string = (configured === "" ? DEFAULT_SITE_URL : configured).replace(
  /\/+$/,
  "",
);

/** Leaves the app for the landing page. It is another origin, so the router cannot do it. */
export function goToLandingPage(): void {
  window.location.assign(SITE_URL);
}
