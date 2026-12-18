import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { currentAnchor, type TocEntry } from "../utils/scenarioToc";
import type { Timers } from "../utils/timers";

/** A heading counts as reached once its top is this far from the scroll top. */
const READ_LINE_PX = 60;

const scrollerOf = (body: HTMLElement | null) =>
  body?.closest<HTMLElement>('[role="tabpanel"]') ?? null;

function readAnchor(
  body: HTMLElement,
  scroller: HTMLElement,
  anchors: string[],
) {
  const origin = scroller.getBoundingClientRect().top;
  const tops = anchors.flatMap((anchor) => {
    const el = body.querySelector(`[data-anchor="${anchor}"]`);
    return el ? [{ anchor, top: el.getBoundingClientRect().top - origin }] : [];
  });
  return currentAnchor(tops, READ_LINE_PX);
}

/**
 * The section being read, and the scroll position kept per World while the
 * app runs. `body` holds the rendered Scenario; the Page panel around it
 * scrolls (ADR 0001).
 */
export function useScenarioScroll(
  body: RefObject<HTMLElement | null>,
  world: string,
  ready: boolean,
  entries: readonly TocEntry[],
  timers: Timers,
) {
  const positions = useRef(new Map<string, number>());
  const [active, setActive] = useState<string | null>(null);
  const anchors = entries.map((e) => e.anchor).join(",");

  const sync = useCallback(() => {
    const el = body.current;
    const scroller = scrollerOf(el);
    if (!el || !scroller) return;
    setActive(readAnchor(el, scroller, anchors ? anchors.split(",") : []));
  }, [body, anchors]);

  useEffect(() => {
    const scroller = scrollerOf(body.current);
    if (!scroller || !ready) return;
    scroller.scrollTop = positions.current.get(world) ?? 0;
    // The section is read at most once per frame; the position is kept at once.
    let frame: number | null = null;
    const onScroll = () => {
      positions.current.set(world, scroller.scrollTop);
      if (frame !== null) return;
      frame = timers.requestFrame(() => {
        frame = null;
        sync();
      });
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    // Reads the section at the restored position at once (a no-op move fires
    // no scroll event).
    // oxlint-disable-next-line react/set-state-in-effect -- the position was restored from outside React; the section is read before paint
    sync();
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      if (frame !== null) timers.cancelFrame(frame);
    };
  }, [body, world, ready, sync, timers]);

  const current = active ?? entries[0]?.anchor ?? null;
  return useMemo(() => ({ active: current, setActive }), [current]);
}
