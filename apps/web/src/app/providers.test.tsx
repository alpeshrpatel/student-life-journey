import { PERSIST_MAX_AGE_MS } from "../lib/offline/persist.js";
import { ApiClientError } from "@slj/api-client";
import { describe, expect, it, vi } from "vitest";
import { createQueryClient, shouldRetry } from "./providers.js";

vi.mock("../lib/api.js", () => ({ api: {} }));
vi.mock("../lib/auth-client.js", () => ({ authClient: { signOut: vi.fn() } }));

describe("query client defaults", () => {
  it("AC4: a 404 is not retried; a network error is retried once", () => {
    const notFound = new ApiClientError(404, "NOT_FOUND", "nope");
    const network = new ApiClientError(0, "NETWORK", "offline");
    expect(shouldRetry(0, notFound)).toBe(false);
    expect(shouldRetry(0, network)).toBe(true);
    expect(shouldRetry(1, network)).toBe(false);
    expect(shouldRetry(0, new ApiClientError(503, "UPSTREAM_UNAVAILABLE", "x"))).toBe(true);
  });

  it("AC4: the retry rule runs for real queries", async () => {
    const client = createQueryClient();
    client.setDefaultOptions({
      queries: { ...client.getDefaultOptions().queries, retryDelay: 0 },
    });
    const notFound = vi.fn(() => Promise.reject(new ApiClientError(404, "NOT_FOUND", "nope")));
    await expect(client.fetchQuery({ queryKey: ["a"], queryFn: notFound })).rejects.toThrow();
    expect(notFound).toHaveBeenCalledTimes(1);
    const offline = vi.fn(() => Promise.reject(new ApiClientError(0, "NETWORK", "offline")));
    await expect(client.fetchQuery({ queryKey: ["b"], queryFn: offline })).rejects.toThrow();
    expect(offline).toHaveBeenCalledTimes(2);
  });

  it("uses the shared stale and gc times", () => {
    const queries = createQueryClient().getDefaultOptions().queries;
    expect(queries?.staleTime).toBe(30_000);
    expect(queries?.gcTime).toBe(PERSIST_MAX_AGE_MS);
    expect(queries?.refetchOnWindowFocus).toBe(true);
  });
});
