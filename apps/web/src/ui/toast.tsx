import {
  createContext,
  type JSX,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export interface ToastOptions {
  message: string;
  action?: { label: string; onClick: () => void };
  durationMs?: number;
}

interface ToastApi {
  show: (options: ToastOptions | string) => void;
  dismiss: () => void;
}

interface ToastState extends ToastApi {
  current: (ToastOptions & { id: number }) | null;
  pause: () => void;
  resume: () => void;
}

const ToastContext = createContext<ToastState | null>(null);

const DEFAULT_MS = 4_000;
const WITH_ACTION_MS = 8_000;

/** Holds the one visible toast; a new toast replaces the current one and restarts the timer. */
export function ToastProvider(props: { children: ReactNode }): JSX.Element {
  const [current, setCurrent] = useState<(ToastOptions & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remaining = useRef(0);
  const startedAt = useRef(0);
  const nextId = useRef(1);

  const clear = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clear();
    setCurrent(null);
  }, [clear]);

  const start = useCallback(
    (ms: number) => {
      clear();
      remaining.current = ms;
      startedAt.current = Date.now();
      timer.current = setTimeout(dismiss, ms);
    },
    [clear, dismiss],
  );

  const show = useCallback(
    (options: ToastOptions | string) => {
      const toast = typeof options === "string" ? { message: options } : options;
      const id = nextId.current++;
      setCurrent({ ...toast, id });
      start(toast.durationMs ?? (toast.action === undefined ? DEFAULT_MS : WITH_ACTION_MS));
    },
    [start],
  );

  const pause = useCallback(() => {
    if (timer.current === null) return;
    clear();
    remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
  }, [clear]);

  const resume = useCallback(() => {
    if (timer.current !== null || remaining.current <= 0) return;
    start(remaining.current);
  }, [start]);

  useEffect(() => clear, [clear]);

  const value = useMemo(
    () => ({ current, show, dismiss, pause, resume }),
    [current, show, dismiss, pause, resume],
  );
  return <ToastContext.Provider value={value}>{props.children}</ToastContext.Provider>;
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (context === null) throw new Error("useToast must be used inside ToastProvider");
  return { show: context.show, dismiss: context.dismiss };
}

/** Pauses while hovered or focused; Escape dismisses while focus is inside. */
function ToastCard({
  toast,
  state,
}: {
  toast: ToastOptions & { id: number };
  state: ToastState;
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const { pause, resume, dismiss } = state;
  useEffect(() => {
    const node = ref.current;
    if (node === null) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    const pairs: [string, EventListener][] = [
      ["mouseenter", pause],
      ["mouseleave", resume],
      ["focusin", pause],
      ["focusout", resume],
      ["keydown", onKey as EventListener],
    ];
    for (const [type, listener] of pairs) node.addEventListener(type, listener);
    return () => {
      for (const [type, listener] of pairs) node.removeEventListener(type, listener);
    };
  }, [pause, resume, dismiss]);

  return (
    <div
      ref={ref}
      className="pointer-events-auto flex items-center gap-4 rounded-[2px] bg-ink px-4 py-3 text-small text-ground"
    >
      <span className="min-w-0 break-words">{toast.message}</span>
      {toast.action === undefined ? null : (
        <button
          type="button"
          className="ms-auto min-h-11 shrink-0 px-2 font-extrabold underline underline-offset-2"
          onClick={() => {
            toast.action?.onClick();
            dismiss();
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}

/** Always-mounted polite live region; place it once in the app shell. */
export function ToastViewport(): JSX.Element {
  const context = useContext(ToastContext);
  const toast = context?.current ?? null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed start-4 bottom-[calc(56px+env(safe-area-inset-bottom)+12px)] z-30 flex max-w-90 flex-col lg:start-[calc(15.25rem+1.5rem)] lg:bottom-6"
    >
      {toast === null || context === null ? null : (
        <ToastCard key={toast.id} toast={toast} state={context} />
      )}
    </div>
  );
}
