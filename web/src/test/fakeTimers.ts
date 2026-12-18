import { act } from "@testing-library/react";
import type { Timers } from "../utils/timers";

/** A manual clock: nothing fires until the test calls `advance`. */
export type FakeTimers = Timers & { advance: (ms: number) => void };

export function createFakeTimers(): FakeTimers {
  let now = 0;
  let nextHandle = 1;
  const pending = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimeout: (fn, ms) => {
      const handle = nextHandle++;
      pending.set(handle, { at: now + ms, fn });
      return handle;
    },
    clearTimeout: (handle) => {
      if (handle !== undefined) pending.delete(handle);
    },
    advance: (ms) =>
      act(() => {
        now += ms;
        const due = [...pending.entries()]
          .filter(([, t]) => t.at <= now)
          .sort(([, a], [, b]) => a.at - b.at);
        for (const [handle, t] of due) {
          if (pending.delete(handle)) t.fn();
        }
      }),
  };
}
