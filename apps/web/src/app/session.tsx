import { ApiClientError } from "@slj/api-client";
import type { MeResponse } from "@slj/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type JSX,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { api } from "../lib/api.js";
import { authClient } from "../lib/auth-client.js";
import { clearPersistedCache } from "../lib/offline/persist.js";
import { queryKeys } from "../lib/query-keys.js";
import { goToLandingPage } from "../lib/site-url.js";

/**
 * Open access (2026-12-05): nobody signs in. A visitor without a session gets a guest account
 * automatically, so `unavailable` only means the app could not reach the server or start one.
 */
export type SessionState =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "signedIn"; user: MeResponse["user"]; onboarded: boolean };

type GuestStart = "idle" | "starting" | "failed";

const isUnauthenticated = (error: unknown): boolean =>
  error instanceof ApiClientError && error.status === 401;

export const ME_QUERY_KEY = queryKeys.me;

const SessionContext = createContext<SessionState>({ status: "loading" });

/**
 * Loads `GET /api/v1/me` and shares the result as the session state. When there is no session it
 * starts a guest one once, then loads `/me` again.
 */
export function SessionProvider(props: { children: ReactNode }): JSX.Element {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ME_QUERY_KEY, queryFn: () => api.me(), retry: false });
  const [guest, setGuest] = useState<GuestStart>("idle");
  const guestTried = useRef(false);
  const needsGuest = me.isError && isUnauthenticated(me.error);
  const { refetch } = me;
  useEffect(() => {
    if (!needsGuest) return;
    // One attempt per page load, so a server that keeps answering 401 cannot cause a loop.
    if (guestTried.current) return;
    guestTried.current = true;
    setGuest("starting");
    authClient.signIn
      .anonymous()
      .then(async (result) => {
        if (result.error) {
          setGuest("failed");
          return;
        }
        const again = await refetch();
        setGuest(again.isError ? "failed" : "idle");
      })
      .catch(() => setGuest("failed"));
  }, [needsGuest, refetch]);
  const userId = me.data?.user.id;
  const previousUserId = useRef(userId);
  useEffect(() => {
    // Keys carry no user ID, so another account must never see this one's cached data.
    if (
      previousUserId.current !== undefined &&
      userId !== undefined &&
      previousUserId.current !== userId
    ) {
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME_QUERY_KEY[0] });
    }
    if (userId !== undefined) previousUserId.current = userId;
  }, [queryClient, userId]);
  let state: SessionState;
  if (me.isPending || guest === "starting" || (needsGuest && guest !== "failed")) {
    state = { status: "loading" };
  } else if (me.isError) {
    state = { status: "unavailable" };
  } else {
    state = { status: "signedIn", user: me.data.user, onboarded: me.data.onboarded };
  }
  return <SessionContext.Provider value={state}>{props.children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}

/** Signs out (accounts that signed in before open access), forgets every cached query and goes to the landing page. */
export function useSignOut(): () => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(async () => {
    await authClient.signOut();
    // Forget the saved copy first, so the next person on this device starts empty.
    await clearPersistedCache(queryClient.getQueryData<MeResponse>(queryKeys.me)?.user.id);
    queryClient.clear();
    goToLandingPage();
  }, [queryClient]);
}
