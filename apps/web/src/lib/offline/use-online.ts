import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";

const subscribe = (listener: () => void): (() => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

/**
 * Whether the browser has a connection. TanStack's `onlineManager` assumes "online" until it sees
 * an event, so a page opened offline would wait forever; `syncOnlineManager` fixes that at start.
 */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

/** Tell TanStack Query the real state at start-up so queries pause instead of failing offline. */
export function syncOnlineManager(): void {
  onlineManager.setOnline(navigator.onLine);
}

/**
 * Like `useOnline`, but only turns false after the connection has stayed down for `delayMs`, so a
 * flicker between two cell towers does not flash a banner. Coming back online shows at once.
 */
export function useSettledOffline(delayMs = 1_000): boolean {
  const online = useOnline();
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (online) {
      setOffline(false);
      return;
    }
    const timer = setTimeout(() => setOffline(true), delayMs);
    return () => clearTimeout(timer);
  }, [online, delayMs]);
  return offline;
}

/** The newest moment any cached answer was fetched from the server, or null when there is none. */
export function useLastSyncedAt(): number | null {
  const queryClient = useQueryClient();
  const read = (): number | null => {
    let newest = 0;
    for (const query of queryClient.getQueryCache().getAll()) {
      if (query.state.status === "success") newest = Math.max(newest, query.state.dataUpdatedAt);
    }
    return newest === 0 ? null : newest;
  };
  const [value, setValue] = useState(read);
  useEffect(() => queryClient.getQueryCache().subscribe(() => setValue(read())), [queryClient]);
  return value;
}

/** How old one query's data is, in whole minutes; null when it has no data. For "Updated N min ago". */
export function useDataAge(queryKey: readonly unknown[]): { ageMinutes: number | null } {
  const queryClient = useQueryClient();
  const read = (): number | null => {
    const updatedAt = queryClient.getQueryState(queryKey)?.dataUpdatedAt ?? 0;
    return updatedAt === 0 ? null : Math.max(0, Math.floor((Date.now() - updatedAt) / 60_000));
  };
  const [ageMinutes, setAge] = useState(read);
  useEffect(() => {
    const update = (): void => setAge(read());
    const unsubscribe = queryClient.getQueryCache().subscribe(update);
    const timer = setInterval(update, 60_000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [queryClient]);
  return { ageMinutes };
}
