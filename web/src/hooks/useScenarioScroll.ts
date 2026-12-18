import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { currentAnchor, type TocEntry } from "../utils/scenarioToc";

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
    const onScroll = () => {
      positions.current.set(world, scroller.scrollTop);
      sync();
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    // Reads the section at the restored position (a no-op move fires nothing).
    scroller.dispatchEvent(new Event("scroll"));
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [body, world, ready, sync]);

  return { active: active ?? entries[0]?.anchor ?? null, setActive };
}
