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
  useId,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  POPOVER_ATTR,
  PopoverParentContext,
  PopoverTreeContext,
  PopoverTreeProvider,
  type PopoverTreeApi,
} from "../hooks/usePopoverTree";
import { useCatalog } from "../i18n/useCatalog";
import * as T from "../utils/popoverTree";
import * as RL from "../utils/ruleLookup";
import { pickTalentText } from "../utils/talentDisplay";
import { OnlyBadge } from "./OnlyBadge";
import { SafeMarkdown } from "./SafeMarkdown";

export type RuleMarkupTextProps = { text: string; ruleLookup?: RL.RuleLookup };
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
const CLOSE_CLS =
  "shrink-0 cursor-pointer rounded px-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const BODY_CLS = "mt-2 max-h-64 overflow-y-auto text-xs";

function PopoverNode(p: PopoverProps & { tree: PopoverTreeApi }) {
  const { tree: api } = p;
  const id = useId();
  const parent = useContext(PopoverParentContext);
  const isOpen = T.isOpen(api.tree, id);
  const pinned = T.isPinned(api.tree, id);
  const { refs, floatingStyles } = F.useFloating({
    open: isOpen,
    placement: "top",
    whileElementsMounted: F.autoUpdate,
    middleware: MW,
  });
  const enter = () => api.enter(id, parent, true);
  const leave = () => api.leave(id);
  const stop = (e: MouseEvent) => e.stopPropagation();
  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        aria-expanded={isOpen}
        aria-pressed={pinned}
        className={TRIGGER_CLS}
        {...{ [POPOVER_ATTR]: id }}
        onMouseEnter={enter}
        onMouseLeave={leave}
        onFocus={enter}
        onBlur={leave}
        onClick={(e) => {
          e.stopPropagation();
          api.togglePin(id, parent);
        }}
      >
        {p.label}
      </button>
      {isOpen && (
        <F.FloatingPortal>
          {/* Escape is handled for the whole tree by usePopoverTree. */}
          {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
          <dialog
            ref={refs.setFloating}
            open
            style={floatingStyles}
            aria-label={p.title.text}
            data-pinned={String(pinned)}
            className={POPOVER_CLS}
            {...{ [POPOVER_ATTR]: `${id}:popup` }}
            onMouseEnter={() => api.enter(id, parent, false)}
            onMouseLeave={leave}
            onFocus={() => api.enter(id, parent, false)}
            onBlur={leave}
            onClick={stop}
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
                onClick={(e) => {
                  stop(e);
                  api.close(id);
                }}
              >
                {"×"}
              </button>
            </div>
            <PopoverParentContext value={id}>{p.children}</PopoverParentContext>
          </dialog>
        </F.FloatingPortal>
      )}
    </>
  );
}

function PopoverTrigger(p: PopoverProps) {
  const tree = useContext(PopoverTreeContext);
  return tree === null ? (
    <PopoverTreeProvider resetKey={null}>
      <PopoverTrigger {...p} />
    </PopoverTreeProvider>
  ) : (
    <PopoverNode {...p} tree={tree} />
  );
}

function TalentTrigger(p: {
  talent: TalentRecord;
  display?: string;
  lookup: RL.RuleLookup;
}) {
  const { talent, display, lookup } = p;
  const { tx, language } = useCatalog();
  const { name, description } = pickTalentText(talent, language);
  const renderText = useCallback(
    (t: string) => <RuleMarkupText text={t} ruleLookup={lookup} />,
    [lookup],
  );
  return (
    <PopoverTrigger
      label={display ?? name.text}
      title={name}
      closeLabel={tx.talents.close}
      badge={<OnlyBadge picks={[name, description]} className={META_CLS} />}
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
        content={description.text}
        lang={description.lang}
        className={BODY_CLS}
        renderText={renderText}
      />
    </PopoverTrigger>
  );
}

export type RuleReferenceProps = {
  type: string;
  id: string;
  /** Replaces the name as the link's text, e.g. "Pierce 2". */
  display?: string;
  lookup: RL.RuleLookup;
};

/**
 * A Reference to a Rule or a talent: a link with a popover, or the display
 * text (else the raw id) when the Rule or talent is unknown.
 */
export function RuleReference(props: RuleReferenceProps) {
  const { type, id, display, lookup } = props;
  const { tx, language } = useCatalog();
  const renderText = useCallback(
    (t: string) => <RuleMarkupText text={t} ruleLookup={lookup} />,
    [lookup],
  );
  if (type === "talents") {
    const talent = lookup.getTalent(id);
    if (!talent) return display ?? id;
    return <TalentTrigger talent={talent} display={display} lookup={lookup} />;
  }
  const rule = lookup.get(type, id);
  if (!rule) return display ?? id;
  const name = pickText(rule.entry.name, language);
  const description = pickText(rule.entry.description, language);
  return (
    <PopoverTrigger
      label={display ?? name.text}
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
        renderText={renderText}
      />
    </PopoverTrigger>
  );
}

export function RuleMarkupText(props: RuleMarkupTextProps) {
  const lookup = props.ruleLookup ?? RL.EMPTY_RULE_LOOKUP;
  return parseRuleMarkup(props.text).map((seg, i) =>
    seg.kind === "text" ? (
      <Fragment key={i}>{seg.text}</Fragment>
    ) : (
      <Fragment key={i}>
        <RuleReference
          type={seg.type}
          id={seg.id}
          display={seg.display}
          lookup={lookup}
        />
      </Fragment>
    ),
  );
}
