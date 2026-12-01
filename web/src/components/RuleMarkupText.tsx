import { parseRuleMarkup } from "@dm-display/shared";
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
} from "@floating-ui/react";
import { Fragment, useState } from "react";
import {
  EMPTY_RULE_LOOKUP,
  type ResolvedRule,
  type RuleLookup,
} from "../utils/ruleLookup";
import { SafeMarkdown } from "./SafeMarkdown";

export type RuleMarkupTextProps = {
  text: string;
  ruleLookup?: RuleLookup;
};

const TRIGGER_CLS =
  "cursor-pointer rounded-xs text-amber-200 underline decoration-dotted decoration-amber-400/80 underline-offset-2 hover:text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const POPOVER_CLS =
  "z-50 w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-slate-700 bg-slate-900 p-3 text-left text-slate-100 shadow-2xl";
const BADGE_CLS =
  "shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300";
const CLOSE_CLS =
  "shrink-0 cursor-pointer rounded px-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";

function RuleTrigger({
  resolved,
  label,
}: {
  resolved: ResolvedRule;
  label: string;
}) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const isOpen = pinned || hovered;
  const { refs, floatingStyles, context } = useFloating({
    open: isOpen,
    onOpenChange: (next) => {
      setHovered(next);
      if (!next) setPinned(false);
    },
    placement: "top",
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip(), shift({ padding: 8 })],
  });
  const hover = useHover(context, {
    enabled: !pinned,
    handleClose: safePolygon(),
  });
  const focus = useFocus(context, { enabled: !pinned });
  const dismiss = useDismiss(context, { enabled: isOpen });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss,
  ]);

  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        aria-expanded={isOpen}
        aria-pressed={pinned}
        className={TRIGGER_CLS}
        {...getReferenceProps({
          onClick: (e) => {
            e.stopPropagation();
            if (pinned) {
              setPinned(false);
              setHovered(false);
            } else {
              setPinned(true);
            }
          },
        })}
      >
        {label}
      </button>
      {isOpen && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            role="dialog"
            aria-label={resolved.entry.name}
            data-pinned={pinned ? "true" : "false"}
            className={POPOVER_CLS}
            {...getFloatingProps({ onClick: (e) => e.stopPropagation() })}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold text-slate-100">
                  {resolved.entry.name}
                </span>
                <span className={BADGE_CLS}>{resolved.typeLabel}</span>
              </div>
              <button
                type="button"
                aria-label="Close rule"
                className={CLOSE_CLS}
                onClick={(e) => {
                  e.stopPropagation();
                  setPinned(false);
                  setHovered(false);
                }}
              >
                ×
              </button>
            </div>
            <div className="mt-2 max-h-64 overflow-y-auto">
              <SafeMarkdown
                content={resolved.entry.description}
                className="text-xs"
              />
            </div>
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

export function RuleMarkupText({
  text,
  ruleLookup = EMPTY_RULE_LOOKUP,
}: RuleMarkupTextProps) {
  return (
    <>
      {parseRuleMarkup(text).map((seg, i) => {
        if (seg.kind === "text") return <Fragment key={i}>{seg.text}</Fragment>;
        const resolved = ruleLookup.get(seg.type, seg.id);
        if (!resolved) {
          return <Fragment key={i}>{seg.display ?? seg.id}</Fragment>;
        }
        return (
          <RuleTrigger
            key={i}
            resolved={resolved}
            label={seg.display ?? resolved.entry.name}
          />
        );
      })}
    </>
  );
}
