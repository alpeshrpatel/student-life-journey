import { useCallback, useSyncExternalStore } from "react";

export type InstallState = "unsupported" | "installed" | "promptable" | "ios-manual";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const SESSIONS_KEY = "slj.sessions";
const DISMISSED_KEY = "slj.install.dismissedAt";
export const SESSION_GAP_MS = 30 * 60_000;
export const DISMISS_MS = 14 * 24 * 60 * 60_000;

let deferred: BeforeInstallPromptEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
const notify = (): void => {
  for (const listener of listeners) listener();
};

/** Chrome fires this once, early. Capture it at start-up and keep it for the install bar. */
export function listenForInstallEvents(target: Window = window): void {
  target.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    notify();
  });
  target.addEventListener("appinstalled", () => {
    deferred = null;
    justInstalled = true;
    notify();
  });
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    (typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches) ||
    nav.standalone === true
  );
}

/** iPhone and iPad Safari only: other iOS browsers cannot add to the Home Screen. */
export function isIosSafari(userAgent: string = navigator.userAgent): boolean {
  return /iPhone|iPad/.test(userAgent) && !/CriOS|FxiOS/.test(userAgent);
}

export function installState(): InstallState {
  if (isStandalone() || import.meta.env.VITE_TARGET === "native") return "installed";
  if (deferred !== null) return "promptable";
  if (isIosSafari()) return "ios-manual";
  return "unsupported";
}

/** True once the browser reported the app as installed during this visit. */
export function wasJustInstalled(): boolean {
  return justInstalled;
}

export function useInstall(): {
  state: InstallState;
  justInstalled: boolean;
  prompt: () => Promise<"accepted" | "dismissed">;
} {
  const subscribe = useCallback((listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);
  const state = useSyncExternalStore(subscribe, installState, () => "unsupported" as const);
  const installed = useSyncExternalStore(subscribe, wasJustInstalled, () => false);
  const prompt = useCallback(async () => {
    const event = deferred;
    if (event === null) return "dismissed" as const;
    await event.prompt();
    const { outcome } = await event.userChoice;
    // The browser lets a saved event be used once.
    deferred = null;
    notify();
    return outcome;
  }, []);
  return { state, justInstalled: installed, prompt };
}

/**
 * Counts app starts, one per 30 minutes of quiet, and returns the count. The install bar waits for
 * the second one so a first-time visitor is never asked to install before seeing the app.
 */
export function countSession(now = Date.now()): number {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSIONS_KEY) ?? "null") as {
      count: number;
      last: number;
    } | null;
    const count = raw === null ? 1 : now - raw.last > SESSION_GAP_MS ? raw.count + 1 : raw.count;
    localStorage.setItem(SESSIONS_KEY, JSON.stringify({ count, last: now }));
    return count;
  } catch {
    return 1;
  }
}

export function sessionCount(): number {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSIONS_KEY) ?? "null") as {
      count: number;
    } | null;
    return raw?.count ?? 1;
  } catch {
    return 1;
  }
}

export function isInstallDismissed(now = Date.now()): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISSED_KEY));
    return at > 0 && now - at < DISMISS_MS;
  } catch {
    return false;
  }
}

export function dismissInstall(now = Date.now()): void {
  try {
    localStorage.setItem(DISMISSED_KEY, String(now));
  } catch {
    // Storage blocked: the bar may return next visit, which is acceptable.
  }
}
