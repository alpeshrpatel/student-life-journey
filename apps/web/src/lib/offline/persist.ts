import type { PersistedClient, Persister } from "@tanstack/react-query-persist-client";
import { clear, createStore, del, get, set } from "idb-keyval";
import { queryKeys } from "../query-keys.js";

/** How long a saved copy stays usable. The query client's `gcTime` must be at least this long. */
export const PERSIST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Query-key prefixes that may be written to disk. Everything else (chat, config, geocoding) stays in memory. */
export const PERSISTED_PREFIXES: readonly (readonly string[])[] = [
  ["me"],
  ["dashboard"],
  ["plan"],
  ["tasks"],
  ["relocation"],
  ["housing", "options"],
  ["places", "saved"],
  ["places", "essential"],
  ["notifications"],
];

/** The device remembers which account's copy to open at start, before `/me` has answered. Not a secret. */
const LAST_USER_KEY = "slj.cache.user";
const keyFor = (userId: string): string => `rq:${userId}`;

let store: ReturnType<typeof createStore> | null = null;
function db(): ReturnType<typeof createStore> {
  store ??= createStore("slj-cache", "queries");
  return store;
}

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null; // blocked storage (some private modes)
  }
}

let warned = false;
function persistUnavailable(): void {
  if (warned) return;
  warned = true;
  // One warning is enough: it tells us the browser refused storage, not what the user did.
  void import("@sentry/react")
    .then((Sentry) =>
      Sentry.captureMessage("persist_unavailable", {
        level: "warning",
        tags: { persist_unavailable: "true" },
      }),
    )
    .catch(() => undefined);
}

export function shouldPersistQuery(query: {
  queryKey: readonly unknown[];
  state: { status: string };
}): boolean {
  if (query.state.status !== "success") return false;
  return PERSISTED_PREFIXES.some((prefix) => prefix.every((part, i) => query.queryKey[i] === part));
}

function userIdOf(client: PersistedClient): string | null {
  const me = client.clientState.queries.find((q) => q.queryKey[0] === queryKeys.me[0]);
  const user = (me?.state.data as { user?: { id?: unknown } } | undefined)?.user;
  return typeof user?.id === "string" ? user.id : null;
}

/**
 * Saves the query cache to IndexedDB under the signed-in account's own key. Nothing is written
 * until `/me` is in the cache, so one account's copy can never be opened by another. Storage
 * that is missing or full never throws: the app just runs without a saved copy.
 */
export function createPersister(): Persister {
  return {
    persistClient: async (client) => {
      const userId = userIdOf(client);
      if (userId === null) return;
      try {
        await set(keyFor(userId), client, db());
        storage()?.setItem(LAST_USER_KEY, userId);
      } catch {
        persistUnavailable();
      }
    },
    restoreClient: async () => {
      try {
        const userId = storage()?.getItem(LAST_USER_KEY);
        if (userId === null || userId === undefined) return undefined;
        return await get<PersistedClient>(keyFor(userId), db());
      } catch {
        persistUnavailable();
        return undefined;
      }
    },
    removeClient: async () => {
      await clearPersistedCache(storage()?.getItem(LAST_USER_KEY) ?? undefined);
    },
  };
}

/** Removes one account's saved copy, or every copy on the device when no ID is given. */
export async function clearPersistedCache(userId?: string): Promise<void> {
  try {
    if (userId === undefined) {
      await clear(db());
      storage()?.removeItem(LAST_USER_KEY);
      return;
    }
    await del(keyFor(userId), db());
    if (storage()?.getItem(LAST_USER_KEY) === userId) storage()?.removeItem(LAST_USER_KEY);
  } catch {
    persistUnavailable();
  }
}
