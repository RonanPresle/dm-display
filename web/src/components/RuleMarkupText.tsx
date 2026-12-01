import { parseRuleMarkup } from "@dm-display/shared";
import * as F from "@floating-ui/react";
import { Fragment, useState, type MouseEvent } from "react";
import * as RL from "../utils/ruleLookup";
import { SafeMarkdown } from "./SafeMarkdown";

export type RuleMarkupTextProps = { text: string; ruleLookup?: RL.RuleLookup };
type Mode = "closed" | "hover" | "pinned";

const MW = [F.offset(8), F.flip(), F.shift({ padding: 8 })];
const TRIGGER_CLS =
  "cursor-pointer rounded-xs text-amber-200 underline decoration-dotted decoration-amber-400/80 underline-offset-2 hover:text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const POPOVER_CLS =
  "z-50 m-0 w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-slate-700 bg-slate-900 p-3 text-left text-slate-100 shadow-2xl";
const BADGE_CLS =
  "shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300";
const CLOSE_CLS =
  "shrink-0 cursor-pointer rounded px-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const BODY_CLS = "mt-2 max-h-64 overflow-y-auto text-xs";

function RuleTrigger(p: { rule: RL.ResolvedRule; label: string }) {
  const [mode, setMode] = useState<Mode>("closed");
  const isOpen = mode !== "closed";
  const pinned = mode === "pinned";
  const { refs, floatingStyles, context } = F.useFloating({
    open: isOpen,
    onOpenChange: (next) => setMode(next ? "hover" : "closed"),
    placement: "top",
    whileElementsMounted: F.autoUpdate,
    middleware: MW,
  });
  const ui = F.useInteractions([
    F.useHover(context, { enabled: !pinned, handleClose: F.safePolygon() }),
    F.useFocus(context, { enabled: !pinned }),
    F.useDismiss(context, { enabled: isOpen }),
  ]);
  const stop = (next?: Mode) => (e: MouseEvent) => {
    e.stopPropagation();
    if (next) setMode(next);
  };
  const onToggle = stop(pinned ? "closed" : "pinned");
  const { name, description } = p.rule.entry;
  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        aria-expanded={isOpen}
        aria-pressed={pinned}
        className={TRIGGER_CLS}
        {...ui.getReferenceProps({ onClick: onToggle })}
      >
        {p.label}
      </button>
      {isOpen && (
        <F.FloatingPortal>
          <dialog
            ref={refs.setFloating}
            open
            style={floatingStyles}
            aria-label={name}
            data-pinned={String(pinned)}
            className={POPOVER_CLS}
            {...ui.getFloatingProps({ onClick: stop() })}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold">{name}</span>
                <span className={BADGE_CLS}>{p.rule.typeLabel}</span>
              </div>
              <button
                type="button"
                aria-label="Close rule"
                className={CLOSE_CLS}
                onClick={stop("closed")}
              >
                ×
              </button>
            </div>
            <SafeMarkdown content={description} className={BODY_CLS} />
          </dialog>
        </F.FloatingPortal>
      )}
    </>
  );
}

export function RuleMarkupText(props: RuleMarkupTextProps) {
  const lookup = props.ruleLookup ?? RL.EMPTY_RULE_LOOKUP;
  return parseRuleMarkup(props.text).map((seg, i) => {
    if (seg.kind === "text") return <Fragment key={i}>{seg.text}</Fragment>;
    const rule = lookup.get(seg.type, seg.id);
    if (!rule) return <Fragment key={i}>{seg.display ?? seg.id}</Fragment>;
    const label = seg.display ?? rule.entry.name;
    return <RuleTrigger key={i} rule={rule} label={label} />;
  });
}
