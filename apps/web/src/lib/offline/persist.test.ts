import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { beforeEach, describe, expect, it, vi } from "vitest";

// An in-memory stand-in for IndexedDB; `failing` simulates a browser that refuses storage.
const memory = new Map<string, unknown>();
let failing = false;
vi.mock("idb-keyval", () => ({
  createStore: () => ({}),
  get: (key: string) =>
    failing ? Promise.reject(new Error("blocked")) : Promise.resolve(memory.get(key)),
  set: (key: string, value: unknown) => {
    if (failing) return Promise.reject(new Error("blocked"));
    memory.set(key, value);
    return Promise.resolve();
  },
  del: (key: string) => {
    memory.delete(key);
    return Promise.resolve();
  },
  clear: () => {
    memory.clear();
    return Promise.resolve();
  },
}));

const { clearPersistedCache, createPersister, shouldPersistQuery } = await import("./persist.js");

const query = (key: unknown[], data: unknown, status = "success") => ({
  queryKey: key,
  queryHash: JSON.stringify(key),
  state: { data, status },
});
const clientFor = (
  userId: string | null,
  extra: ReturnType<typeof query>[] = [],
): PersistedClient =>
  ({
    timestamp: Date.now(),
    buster: "test",
    clientState: {
      mutations: [],
      queries: [
        ...(userId === null ? [] : [query(["me"], { user: { id: userId } })]),
        query(["dashboard"], { score: 80 }),
        ...extra,
      ],
    },
  }) as unknown as PersistedClient;

beforeEach(() => {
  memory.clear();
  failing = false;
  localStorage.clear();
});

describe("what may be saved (S-R2-003)", () => {
  it("allows the listed screens and nothing else", () => {
    for (const key of [
      ["me"],
      ["dashboard"],
      ["tasks", "OPEN"],
      ["housing", "options"],
      ["places", "saved"],
    ]) {
      expect(shouldPersistQuery({ queryKey: key, state: { status: "success" } }), key.join()).toBe(
        true,
      );
    }
    for (const key of [
      ["concierge", "conversation"],
      ["config"],
      ["geo", "autocomplete", "x"],
      ["housing", "other"],
    ]) {
      expect(shouldPersistQuery({ queryKey: key, state: { status: "success" } }), key.join()).toBe(
        false,
      );
    }
  });

  it("never saves a query that is in an error state", () => {
    expect(shouldPersistQuery({ queryKey: ["dashboard"], state: { status: "error" } })).toBe(false);
  });
});

describe("the saved copy per account", () => {
  it("restores the account that was open last, and only that one", async () => {
    const persister = createPersister();
    await persister.persistClient(clientFor("user-a"));
    expect((await persister.restoreClient())?.clientState.queries).toHaveLength(2);
    expect([...memory.keys()]).toEqual(["rq:user-a"]);
  });

  it("writes nothing until /me is known, so no copy is ever filed under the wrong person", async () => {
    await createPersister().persistClient(clientFor(null));
    expect(memory.size).toBe(0);
  });

  it("removes one account's copy at sign-out and leaves another's", async () => {
    const persister = createPersister();
    await persister.persistClient(clientFor("user-a"));
    memory.set("rq:user-b", {});
    await clearPersistedCache("user-a");
    expect([...memory.keys()]).toEqual(["rq:user-b"]);
    expect(await persister.restoreClient()).toBeUndefined();
  });

  it("clears every copy when no account is named (account deletion)", async () => {
    await createPersister().persistClient(clientFor("user-a"));
    memory.set("rq:user-b", {});
    await clearPersistedCache();
    expect(memory.size).toBe(0);
    expect(localStorage.getItem("slj.cache.user")).toBeNull();
  });

  it("keeps no token and no chat in what it writes", async () => {
    const marker = "SECRET-TOKEN-MARKER";
    const client = clientFor("user-a", [
      query(["concierge", "conversation"], { messages: [marker] }),
      query(["dashboard", "bad"], { x: 1 }, "error"),
    ]);
    // The provider filters with shouldPersistQuery before it calls the persister; do the same here.
    client.clientState.queries = client.clientState.queries.filter((q) =>
      shouldPersistQuery(q as never),
    );
    await createPersister().persistClient(client);
    const written = JSON.stringify([...memory.values()]);
    expect(written).not.toContain(marker);
    expect(written).not.toContain("concierge");
    expect(written).not.toContain('"status":"error"');
  });

  it("carries on without throwing when storage is blocked", async () => {
    failing = true;
    localStorage.setItem("slj.cache.user", "user-a");
    const persister = createPersister();
    await expect(persister.persistClient(clientFor("user-a"))).resolves.toBeUndefined();
    await expect(persister.restoreClient()).resolves.toBeUndefined();
  });
});
