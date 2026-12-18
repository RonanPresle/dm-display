/** The timer functions injected into code that waits, so tests drive the clock. */
export type Timers = {
  setTimeout: (fn: () => void, ms: number) => number;
  clearTimeout: (handle: number | undefined) => void;
};

export const browserTimers: Timers = {
  setTimeout: (fn, ms) => window.setTimeout(fn, ms),
  clearTimeout: (handle) => window.clearTimeout(handle),
};
