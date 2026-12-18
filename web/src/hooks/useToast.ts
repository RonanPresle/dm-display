import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Timers } from "../utils/timers";

export const TOAST_MS = 3200;

type ShowToast = (message: string) => void;

/** One Toast at a time: a new message replaces the current one and its timer. */
export function useToastState(timers: Timers) {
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
