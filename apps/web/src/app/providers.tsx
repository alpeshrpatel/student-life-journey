import { ApiClientError } from "@slj/api-client";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ME_QUERY_KEY, SessionProvider } from "./session.js";

/** A 401 from any call means the session ended mid-use: re-check `/me`, which sends the user to sign-in. */
function onApiError(error: unknown): void {
  if (error instanceof ApiClientError && error.code === "UNAUTHENTICATED") {
    void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
  }
}

const queryClient: QueryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.queryKey[0] !== ME_QUERY_KEY[0]) onApiError(error);
    },
  }),
  mutationCache: new MutationCache({ onError: onApiError }),
});

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  );
}
