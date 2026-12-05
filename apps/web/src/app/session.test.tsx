import type { MeResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { describe, expect, it, vi } from "vitest";
import { queryKeys } from "../lib/query-keys.js";
import { SessionProvider, useSignOut } from "./session.js";
import { aLegal, aProfile } from "../test/profile.js";

const { me } = vi.hoisted(() => ({ me: vi.fn<() => Promise<MeResponse>>() }));
vi.mock("../lib/api.js", () => ({ api: { me } }));
vi.mock("../lib/auth-client.js", () => ({
  authClient: {
    signOut: vi.fn(() => Promise.resolve()),
    signIn: { anonymous: vi.fn(() => Promise.resolve({ error: null })) },
  },
}));
const { goToLandingPage } = vi.hoisted(() => ({ goToLandingPage: vi.fn() }));
vi.mock("../lib/site-url.js", () => ({ goToLandingPage }));

const meFor = (id: string): MeResponse => ({
  user: { id, email: `${id}@example.com`, name: id, image: null },
  onboarded: true,
  profile: aProfile,
  legal: aLegal,
});

function SignOutButton() {
  const signOut = useSignOut();
  return (
    <button type="button" onClick={() => void signOut()}>
      Sign out
    </button>
  );
}

describe("session cache", () => {
  it("AC3: sign-out empties the query cache", async () => {
    me.mockResolvedValue(meFor("u1"));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.dashboard, { cached: true });
    const router = createMemoryRouter([{ path: "/", element: <SignOutButton /> }], {
      initialEntries: ["/"],
    });
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(goToLandingPage).toHaveBeenCalledTimes(1));
    expect(client.getQueryCache().getAll()).toHaveLength(0);
  });

  it("clears cached data when the signed-in user changes", async () => {
    me.mockResolvedValueOnce(meFor("u1"));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <SessionProvider>
          <p>app</p>
        </SessionProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(client.getQueryData(queryKeys.me)).toBeDefined());
    client.setQueryData(queryKeys.dashboard, { cached: true });
    me.mockResolvedValueOnce(meFor("u2"));
    await client.refetchQueries({ queryKey: queryKeys.me });
    await waitFor(() => expect(client.getQueryData(queryKeys.dashboard)).toBeUndefined());
  });
});
