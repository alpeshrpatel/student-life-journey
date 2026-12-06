import type { ConfigResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useConfig } from "./use-config.js";

const { config } = vi.hoisted(() => ({ config: vi.fn<() => Promise<ConfigResponse>>() }));
vi.mock("../api.js", () => ({ api: { config } }));

let client: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useConfig", () => {
  beforeEach(() => {
    config.mockReset();
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it("AC2: a failed config call keeps risky flags off and sign-ups open", async () => {
    config.mockImplementation(() => Promise.reject(new Error("down")));
    const { result } = renderHook(() => useConfig(), { wrapper });
    expect(result.current.flags.conciergeEnabled).toBe(false);
    await waitFor(() => expect(config).toHaveBeenCalled());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.flags.conciergeEnabled).toBe(false);
    expect(result.current.flags.signupsOpen).toBe(true);
  });

  it("returns flags from the API", async () => {
    config.mockResolvedValue({
      flags: { conciergeEnabled: true, signupsOpen: false, unknownFlag: true },
      minClientVersion: "1.2.0",
      legal: { privacyVersion: "2026-01", termsVersion: "2026-02" },
      signIn: { google: true },
    });
    const { result } = renderHook(() => useConfig(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await waitFor(() => expect(result.current.flags.conciergeEnabled).toBe(true));
    expect(result.current.flags.signupsOpen).toBe(false);
    expect(result.current.flags.pushEnabled).toBe(false);
    expect(result.current.minClientVersion).toBe("1.2.0");
    expect(result.current.legal.termsVersion).toBe("2026-02");
    expect(result.current.signIn.google).toBe(true);
  });
});
