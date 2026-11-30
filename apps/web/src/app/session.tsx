import type { MeResponse } from "@slj/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, type JSX, type ReactNode, useCallback, useContext } from "react";
import { useNavigate } from "react-router";
import { api } from "../lib/api.js";
import { authClient } from "../lib/auth-client.js";

export type SessionState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "signedIn"; user: MeResponse["user"]; onboarded: boolean };

export const ME_QUERY_KEY = ["me"] as const;

const SessionContext = createContext<SessionState>({ status: "loading" });

/** `onboarded` arrives with S-R0-025; until the API sends it, a missing field means `false`. */
function isOnboarded(me: MeResponse): boolean {
  return "onboarded" in me && me.onboarded === true;
}

/** Loads `GET /api/v1/me` once and shares the result as the session state. */
export function SessionProvider(props: { children: ReactNode }): JSX.Element {
  const me = useQuery({ queryKey: ME_QUERY_KEY, queryFn: () => api.me(), retry: false });
  let state: SessionState;
  if (me.isPending) {
    state = { status: "loading" };
  } else if (me.isError) {
    // UNAUTHENTICATED and every other failure land on sign-in; screens offer a retry.
    state = { status: "signedOut" };
  } else {
    state = { status: "signedIn", user: me.data.user, onboarded: isOnboarded(me.data) };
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
