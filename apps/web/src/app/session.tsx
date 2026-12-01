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
} from "react";
import { useNavigate } from "react-router";
import { api } from "../lib/api.js";
import { authClient } from "../lib/auth-client.js";
import { queryKeys } from "../lib/query-keys.js";

export type SessionState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "signedIn"; user: MeResponse["user"]; onboarded: boolean };

export const ME_QUERY_KEY = queryKeys.me;

const SessionContext = createContext<SessionState>({ status: "loading" });

/** Loads `GET /api/v1/me` once and shares the result as the session state. */
export function SessionProvider(props: { children: ReactNode }): JSX.Element {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ME_QUERY_KEY, queryFn: () => api.me(), retry: false });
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
  if (me.isPending) {
    state = { status: "loading" };
  } else if (me.isError) {
    // UNAUTHENTICATED and every other failure land on sign-in; screens offer a retry.
    state = { status: "signedOut" };
  } else {
    state = { status: "signedIn", user: me.data.user, onboarded: me.data.onboarded };
  }
  return <SessionContext.Provider value={state}>{props.children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}

/** Signs out, forgets every cached query and goes to sign-in. */
export function useSignOut(): () => Promise<void> {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useCallback(async () => {
    await authClient.signOut();
    queryClient.clear();
    await navigate("/signin");
  }, [queryClient, navigate]);
}
