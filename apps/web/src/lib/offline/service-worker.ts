import { useSyncExternalStore } from "react";

type Register = (options: {
  onNeedRefresh: () => void;
  onRegisteredSW: (url: string, registration: ServiceWorkerRegistration | undefined) => void;
}) => (reloadPage?: boolean) => Promise<void>;

/** What the update bar needs: is a new version waiting, and how to switch to it. */
interface UpdateState {
  ready: boolean;
  apply: () => Promise<void>;
}

let state: UpdateState = { ready: false, apply: () => Promise.resolve() };
const listeners = new Set<() => void>();
const publish = (next: UpdateState): void => {
  state = next;
  for (const listener of listeners) listener();
};

export const UPDATE_CHECK_MS = 60 * 60_000;

/**
 * Registers the service worker (S-R2-002). A new version waits until the person taps Reload, so
 * code is never swapped under an open form. It looks for one now and every hour while the tab is
 * visible. `register` is `registerSW` from `virtual:pwa-register`, passed in so tests need no worker.
 */
export function startServiceWorker(register: Register): { stop: () => void } {
  let timer: ReturnType<typeof setInterval> | undefined;
  let registration: ServiceWorkerRegistration | undefined;
  const updateSW = register({
    onNeedRefresh: () => publish({ ready: true, apply: () => updateSW(true) }),
    onRegisteredSW: (_url, reg) => {
      registration = reg;
    },
  });
  timer = setInterval(() => {
    if (document.visibilityState === "visible") void registration?.update().catch(() => undefined);
  }, UPDATE_CHECK_MS);
  return {
    stop: () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    },
  };
}

/** Test seam: forget any pending update. */
export function resetUpdateState(): void {
  publish({ ready: false, apply: () => Promise.resolve() });
}

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}

/** The update bar's "Later": hides the bar until the next page load. */
export function dismissUpdate(): void {
  publish({ ...state, ready: false });
}
