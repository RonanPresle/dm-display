import {
  parseRuleMarkup,
  pickText,
  type TalentRecord,
} from "@dm-display/shared";
import * as F from "@floating-ui/react";
import {
  Fragment,
  useCallback,
  useContext,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useCatalog } from "../i18n/useCatalog";
import * as RL from "../utils/ruleLookup";
import {
  resolveTalentLocale,
  type TalentLanguage,
} from "../utils/talentDisplay";
import { OnlyBadge } from "./OnlyBadge";
import { PageVisitContext } from "./pageActive";
import { SafeMarkdown } from "./SafeMarkdown";

export type RuleMarkupTextProps = { text: string; ruleLookup?: RL.RuleLookup };
type Mode = "closed" | "hover" | "pinned";
type PopoverProps = {
  label: string;
  /** The popover's name: game text, with its own language. */
  title: { text: string; lang: string };
  closeLabel: string;
  badge?: ReactNode;
  children: ReactNode;
};

const MW = [F.offset(8), F.flip(), F.shift({ padding: 8 })];
const TRIGGER_CLS =
  "cursor-pointer rounded-xs text-amber-200 underline decoration-dotted decoration-amber-400/80 underline-offset-2 hover:text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const POPOVER_CLS =
  "z-50 m-0 w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-slate-700 bg-slate-900 p-3 text-left text-slate-100 shadow-2xl";
const BADGE_CLS =
  "shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300";
const META_CLS =
  "rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200";
const CUSTOM_CLS =
  "rounded border border-violet-500/40 bg-violet-950/60 px-1.5 py-0.5 text-[10px] font-medium text-violet-200";
const LANG_BTN =
  "shrink-0 cursor-pointer rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 hover:border-amber-400 hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const CLOSE_CLS =
  "shrink-0 cursor-pointer rounded px-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const BODY_CLS = "mt-2 max-h-64 overflow-y-auto text-xs";

function PopoverNode(p: PopoverProps) {
  // The popup is portaled out of its Page, so it only lives for the visit it
  // was opened in: hiding the Page closes it for good.
  const visit = useContext(PageVisitContext);
  const [opened, setOpened] = useState<{ mode: Mode; visit: number | null }>({
    mode: "closed",
    visit,
  });
  const mode = opened.visit === visit ? opened.mode : "closed";
  const setMode = (next: Mode) => setOpened({ mode: next, visit });
  const isOpen = mode !== "closed";
  const pinned = mode === "pinned";
  const nodeId = F.useFloatingNodeId();
  const { refs, floatingStyles, context } = F.useFloating({
    nodeId,
    open: isOpen,
    onOpenChange: (next) => setMode(next ? "hover" : "closed"),
    placement: "top",
    whileElementsMounted: F.autoUpdate,
    middleware: MW,
  });
  const ui = F.useInteractions([
    F.useHover(context, { enabled: !pinned, handleClose: F.safePolygon() }),
    F.useFocus(context, { enabled: !pinned }),
    F.useDismiss(context, { enabled: isOpen, bubbles: false }),
  ]);
  const stop = (next?: Mode) => (e: MouseEvent) => {
    e.stopPropagation();
    if (next) setMode(next);
  };
  const onToggle = stop(pinned ? "closed" : "pinned");
  return (
    <F.FloatingNode id={nodeId}>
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
            aria-label={p.title.text}
            data-pinned={String(pinned)}
            className={POPOVER_CLS}
            {...ui.getFloatingProps({ onClick: stop() })}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span lang={p.title.lang} className="text-sm font-semibold">
                  {p.title.text}
                </span>
                {p.badge}
              </div>
              <button
                type="button"
                aria-label={p.closeLabel}
                className={CLOSE_CLS}
                onClick={stop("closed")}
              >
                {"×"}
              </button>
            </div>
            {p.children}
          </dialog>
        </F.FloatingPortal>
      )}
    </F.FloatingNode>
  );
}

function PopoverTrigger(p: PopoverProps) {
  return F.useFloatingParentNodeId() === null ? (
    <F.FloatingTree>
      <PopoverNode {...p} />
    </F.FloatingTree>
  ) : (
    <PopoverNode {...p} />
  );
}

function TalentTrigger(p: {
  talent: TalentRecord;
  display?: string;
  lookup: RL.RuleLookup;
}) {
  const { talent, display, lookup } = p;
  const { tx } = useCatalog();
  const base = lookup.talentLanguage ?? "fr";
  const [ov, setOv] = useState<{
    base: TalentLanguage;
    lang: TalentLanguage;
  } | null>(null);
  if (ov && ov.base !== base) setOv(null);
  const preferred = ov?.base === base ? ov.lang : base;
  const { lang, text, isFallback, hasBoth } = resolveTalentLocale(
    talent,
    preferred,
  );
  const triggerLabel = display ?? resolveTalentLocale(talent, base).text.name;
  const other: TalentLanguage = lang === "fr" ? "en" : "fr";
  const otherLabel = other.toUpperCase();
  const badge = hasBoth ? (
    <button
      type="button"
      title={tx.talents.switchTo(otherLabel)}
      className={LANG_BTN}
      onClick={() => setOv({ base, lang: other })}
    >
      {otherLabel}
    </button>
  ) : isFallback ? (
    <span className={META_CLS}>{tx.freeText.only(lang.toUpperCase())}</span>
  ) : null;
  const renderText = useCallback(
    (t: string) => <RuleMarkupText text={t} ruleLookup={lookup} />,
    [lookup],
  );
  return (
    <PopoverTrigger
      label={triggerLabel}
      title={{ text: text.name, lang }}
      closeLabel={tx.talents.close}
      badge={badge}
    >
      <div className="mt-1.5 flex flex-wrap gap-1">
        <span className={META_CLS}>{tx.talents.tierN(talent.tier)}</span>
        <span className={META_CLS}>{tx.activations[talent.activation]}</span>
        <span className={META_CLS}>
          {talent.ranked ? tx.talents.ranked : tx.talents.notRanked}
        </span>
        {talent.source && <span className={META_CLS}>{talent.source}</span>}
        {talent.isCustom && (
          <span className={CUSTOM_CLS}>{tx.talents.custom}</span>
        )}
      </div>
      <SafeMarkdown
        content={text.description}
        className={BODY_CLS}
        renderText={renderText}
      />
    </PopoverTrigger>
  );
}

export function RuleMarkupText(props: RuleMarkupTextProps) {
  const { tx, language } = useCatalog();
  const lookup = props.ruleLookup ?? RL.EMPTY_RULE_LOOKUP;
  return parseRuleMarkup(props.text).map((seg, i) => {
    if (seg.kind === "text") return <Fragment key={i}>{seg.text}</Fragment>;
    if (seg.type === "talents") {
      const talent = lookup.getTalent?.(seg.id);
      if (!talent) return <Fragment key={i}>{seg.display ?? seg.id}</Fragment>;
      return (
        <TalentTrigger
          key={i}
          talent={talent}
          display={seg.display}
          lookup={lookup}
        />
      );
    }
    const rule = lookup.get(seg.type, seg.id);
    if (!rule) return <Fragment key={i}>{seg.display ?? seg.id}</Fragment>;
    const name = pickText(rule.entry.name, language);
    const description = pickText(rule.entry.description, language);
    return (
      <PopoverTrigger
        key={i}
        label={seg.display ?? name.text}
        title={name}
        closeLabel={tx.rules.closeRule}
        badge={
          <>
            <span className={BADGE_CLS}>{rule.typeLabel}</span>
            <OnlyBadge picks={[name, description]} className={META_CLS} />
          </>
        }
      >
        <SafeMarkdown
          content={description.text}
          lang={description.lang}
          className={BODY_CLS}
        />
      </PopoverTrigger>
    );
  });
}
