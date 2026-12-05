import { UpstreamUnavailableError } from "../../shared/errors.js";

const BASE = "https://api.geoapify.com";

export interface GeoapifyOptions {
  apiKey: string;
  fetch: typeof fetch;
  timeoutMs?: number;
}

/**
 * GET a Geoapify path and return its JSON. The key travels in the `apiKey` query parameter and is
 * never logged or put in an error message. A non-2xx answer or a timeout throws `UpstreamUnavailableError`.
 */
export async function geoapifyGet(
  path: string,
  params: Record<string, string | number>,
  options: GeoapifyOptions,
): Promise<unknown> {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("apiKey", options.apiKey);
  try {
    const res = await options.fetch(url.toString(), {
      signal: AbortSignal.timeout(options.timeoutMs ?? 3000),
    });
    if (!res.ok) throw new UpstreamUnavailableError("Geoapify");
    return await res.json();
  } catch (e) {
    if (e instanceof UpstreamUnavailableError) throw e;
    throw new UpstreamUnavailableError("Geoapify");
  }
}
