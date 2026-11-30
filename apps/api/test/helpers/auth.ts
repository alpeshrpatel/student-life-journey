import { exports } from "cloudflare:workers";
import { expect } from "vitest";

/** The dev/test token from `wrangler.jsonc`. */
export const TEST_SUPPORT_TOKEN = "local-test-token";

/** Signs in (creating the user on first use) through the test-only endpoint. */
export async function signInAs(
  email: string,
  name?: string,
): Promise<{ cookie: string; userId: string }> {
  const res = await exports.default.fetch("http://example.com/api/test/session", {
    method: "POST",
    headers: { "content-type": "application/json", "x-test-support-token": TEST_SUPPORT_TOKEN },
    body: JSON.stringify(name === undefined ? { email } : { email, name }),
  });
  expect(res.status).toBe(200);
  const cookie = res.headers
    .getSetCookie()
    .map((value) => value.split(";")[0] ?? "")
    .filter((value) => value.length > 0)
    .join("; ");
  const body: { userId: string } = await res.json();
  return { cookie, userId: body.userId };
}

/** Adds the session `Cookie` header to a request. */
export function authed(cookie: string, init: RequestInit = {}): RequestInit {
  const headers = new Headers(init.headers);
  headers.set("cookie", cookie);
  return { ...init, headers };
}
