import { ApiClientError } from "@slj/api-client";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import type { ReactNode } from "react";
import { createPersister, PERSIST_MAX_AGE_MS, shouldPersistQuery } from "../lib/offline/persist.js";
import { queryKeys } from "../lib/query-keys.js";
import { ToastProvider } from "../ui/toast.js";
import { SessionProvider } from "./session.js";

/** No retry for a 4xx answer (it will not change); one retry for network and server errors. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiClientError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < 1;
}

/** The app's query client with the shared defaults (S-R1-065). */
export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Must be at least the persisted max age, or a restored query is collected straight away.
        gcTime: PERSIST_MAX_AGE_MS,
        retry: shouldRetry,
        refetchOnWindowFocus: true,
      },
    },
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.queryKey[0] !== queryKeys.me[0]) onApiError(error);
      },
    }),
    mutationCache: new MutationCache({ onError: onApiError }),
  });

  /** A 401 from any call means the session ended mid-use: re-check `/me`, which sends the user to sign-in. */
  function onApiError(error: unknown): void {
    if (error instanceof ApiClientError && error.code === "UNAUTHENTICATED") {
      void client.invalidateQueries({ queryKey: queryKeys.me });
    }
  }

  return client;
}

const queryClient = createQueryClient();
const persister = createPersister();
const persistOptions = {
  persister,
  maxAge: PERSIST_MAX_AGE_MS,
  // A new build drops the old saved copy, so a changed response shape never meets old code.
  buster: import.meta.env.VITE_APP_VERSION ?? "dev",
  dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
};

export function Providers({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <SessionProvider>
        <ToastProvider>{children}</ToastProvider>
      </SessionProvider>
    </PersistQueryClientProvider>
  );
}
