/** A fetch double: records every call and answers from a handler. No test may use the network. */
export interface FakeFetch {
  fetch: typeof fetch;
  calls: { url: string }[];
}

export function fakeFetch(handler: (url: URL) => Response | Promise<Response> | Error): FakeFetch {
  const calls: { url: string }[] = [];
  const impl = async (input: Parameters<typeof fetch>[0]): Promise<Response> => {
    const url = new URL(
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
    );
    calls.push({ url: url.toString() });
    const out = await handler(url);
    if (out instanceof Error) throw out;
    return out;
  };
  return { fetch: impl, calls };
}

export const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
