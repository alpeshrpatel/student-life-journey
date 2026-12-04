/** Decides what a response means for a link (S-R2-071). Pure, so it can be tested. */
const domain = (url) => new URL(url).hostname.split(".").slice(-2).join(".");

/** `status` is absent when the request failed; `error` then says how. */
export function classify({ url, finalUrl = url, status, error }) {
  if (status === undefined) return error === "timeout" ? "unknown" : "broken";
  // Many big sites refuse automated requests: that says nothing about the link.
  if ([401, 403, 406, 429, 999].includes(status)) return "unknown";
  if (status >= 200 && status < 300) return domain(url) === domain(finalUrl) ? "ok" : "moved";
  return "broken";
}
