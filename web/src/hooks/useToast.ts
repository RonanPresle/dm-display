import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

/** The timer functions the Toast needs, injected so tests drive the clock. */
export type ToastTimers = {
  setTimeout: (fn: () => void, ms: number) => number;
  clearTimeout: (handle: number) => void;
};

export const browserTimers: ToastTimers = {
  setTimeout: (fn, ms) => window.setTimeout(fn, ms),
  clearTimeout: (handle) => window.clearTimeout(handle),
};

export const TOAST_MS = 3200;

type ShowToast = (message: string) => void;

/** One Toast at a time: a new message replaces the current one and its timer. */
export function useToastState(timers: ToastTimers) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | null>(null);
  const stop = useCallback(() => {
    if (timer.current !== null) timers.clearTimeout(timer.current);
    timer.current = null;
  }, [timers]);
  const show = useCallback<ShowToast>(
    (next) => {
      stop();
      setMessage(next);
      timer.current = timers.setTimeout(() => {
        timer.current = null;
        setMessage(null);
      }, TOAST_MS);
    },
    [stop, timers],
  );
  useEffect(() => stop, [stop]);
  return { message, show };
}

export const ToastContext = createContext<ShowToast>(() => {});

/** Shows a Toast from anywhere in the GM screen (GLOSSARY: Toast). */
export const useToast = () => useContext(ToastContext);
