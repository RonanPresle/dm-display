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
  PopoverActionsContext,
  PopoverStoreContext,
  PopoverTreeProvider,
  usePopoverStatus,
  usePopoverStore,
  type PopoverActions,
  type PopoverStore,
} from "../hooks/usePopoverTree";
import { GoToRulesContext } from "../hooks/useGoToRules";
import { GoToTalentsContext } from "../hooks/useGoToTalents";
import { useCatalog } from "../i18n/useCatalog";
import * as RL from "../utils/ruleLookup";
import { pickTalentText, talentSourceLabel } from "../utils/talentDisplay";
import { OnlyBadge } from "./OnlyBadge";
import { SafeMarkdown } from "./SafeMarkdown";
import { RuleBook } from "./RuleBook";
import { SkillMeta } from "./SkillMeta";
import { Tag } from "./ui/Tag";

export type RuleMarkupTextProps = { text: string; ruleLookup?: RL.RuleLookup };
type PopoverProps = {
  label: string;
  /** The popover's name: game text, with its own language. */
  title: { text: string; lang: string };
  closeLabel: string;
  badge?: ReactNode;
  children: ReactNode;
  /** The go-to link under the body, when the popover has somewhere to go. */
  goTo?: { label: string; onGo: () => void };
};

const MW = [F.offset(8), F.flip(), F.shift({ padding: 8 })];
const TRIGGER_CLS =
  "cursor-pointer rounded-xs text-accent-700 underline decoration-dotted decoration-accent-500 underline-offset-2 hover:text-accent-800 dark:text-amber-200 dark:decoration-amber-400/80 dark:hover:text-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const POPOVER_CLS =
  "z-50 m-0 flex w-[310px] max-w-[calc(100vw-1rem)] flex-col gap-1.5 rounded-md border border-divider bg-bg px-3 pt-2.5 pb-2 text-left font-body text-[13px] text-text shadow-(--shadow-lg) data-[pinned=true]:border-accent";
const ONLY_CLS =
  "inline-flex items-center rounded-[calc(var(--radius-md)*0.75)] bg-neutral-100 px-[7px] py-px text-[10.5px] tracking-[0.02em] text-neutral-800";
const CLOSE_CLS =
  "shrink-0 cursor-pointer rounded p-0.5 text-sm leading-none text-neutral-600 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const GOTO_CLS =
  "cursor-pointer self-start rounded text-[12px] text-accent underline underline-offset-2 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";
const BODY_CLS = "max-h-64 overflow-y-auto leading-normal text-[13px]";

function PopoverNode(
  p: PopoverProps & { store: PopoverStore; api: PopoverActions },
) {
  const { store, api } = p;
  const id = useId();
  const parent = useContext(PopoverParentContext);
  const status = usePopoverStatus(store, id);
  const isOpen = status !== "closed";
  const pinned = status === "pinned";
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
            <div className="flex items-center gap-1.5">
              <span
                lang={p.title.lang}
                className="mr-auto font-heading text-[18px] leading-tight font-(--font-heading-weight)"
              >
                {p.title.text}
              </span>
              {p.badge}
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
            {p.goTo && (
              <button
                type="button"
                className={GOTO_CLS}
                onClick={(e) => {
                  stop(e);
                  api.closeAll();
                  p.goTo?.onGo();
                }}
              >
                {p.goTo.label}
              </button>
            )}
          </dialog>
        </F.FloatingPortal>
      )}
    </>
  );
}

function PopoverTrigger(p: PopoverProps) {
  const store = useContext(PopoverStoreContext);
  const api = useContext(PopoverActionsContext);
  return store === null || api === null ? (
    <OwnPopoverTree>
      <PopoverTrigger {...p} />
    </OwnPopoverTree>
  ) : (
    <PopoverNode {...p} store={store} api={api} />
  );
}

/** A tree of its own, for a reference rendered outside any shell. */
function OwnPopoverTree(p: { children: ReactNode }) {
  const store = usePopoverStore();
  return <PopoverTreeProvider store={store}>{p.children}</PopoverTreeProvider>;
}

function TalentTrigger(p: {
  talent: TalentRecord;
  display?: string;
  lookup: RL.RuleLookup;
}) {
  const { talent, display, lookup } = p;
  const { tx, language } = useCatalog();
  const goToTalents = useContext(GoToTalentsContext);
  const { name, description } = pickTalentText(talent, language);
  const source = talentSourceLabel(talent, tx.npcSheet.officialBooks);
  const renderText = useCallback(
    (t: string) => <RuleMarkupText text={t} ruleLookup={lookup} />,
    [lookup],
  );
  return (
    <PopoverTrigger
      label={display ?? name.text}
      title={name}
      closeLabel={tx.talents.close}
      badge={<OnlyBadge picks={[name, description]} className={ONLY_CLS} />}
      goTo={
        goToTalents
          ? {
              label: tx.talents.goTo,
              onGo: () => goToTalents({ id: talent.id, name: name.text }),
            }
          : undefined
      }
    >
      <div className="flex flex-wrap gap-1">
        <Tag variant="neutral" compact>
          {tx.talents.tierN(talent.tier)}
        </Tag>
        <Tag variant="neutral" compact>
          {tx.activations[talent.activation]}
        </Tag>
        <Tag variant="neutral" compact>
          {talent.ranked ? tx.talents.ranked : tx.talents.notRanked}
        </Tag>
        {source && (
          <Tag variant="neutral" compact>
            {source}
          </Tag>
        )}
        {talent.isCustom && (
          <Tag variant="outline" compact>
            {tx.talents.custom}
          </Tag>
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
  const goToRules = useContext(GoToRulesContext);
  const renderText = useCallback(
    (t: string) => <RuleMarkupText text={t} ruleLookup={lookup} />,
    [lookup],
  );
  const resolved = lookup.resolve(type, id);
  if (resolved.kind === "talent")
    return (
      <TalentTrigger
        talent={resolved.talent}
        display={display}
        lookup={lookup}
      />
    );
  if (resolved.kind !== "rule") return display ?? id;
  const { ruleType, entry, skill } = resolved;
  const tags: Record<string, string | undefined> = tx.rules.tag;
  const typeTag = tags[ruleType];
  const name = pickText(entry.name, language);
  const description = pickText(entry.description, language);
  return (
    <PopoverTrigger
      label={display ?? name.text}
      title={name}
      closeLabel={tx.rules.closeRule}
      goTo={
        goToRules
          ? { label: tx.rules.goTo, onGo: () => goToRules({ type, id }) }
          : undefined
      }
      badge={
        <>
          {typeTag && (
            <Tag variant="accent" compact>
              {typeTag}
            </Tag>
          )}
          {!skill && <RuleBook source={entry.source} />}
          <OnlyBadge
            picks={description.text ? [name, description] : [name]}
            className={ONLY_CLS}
          />
        </>
      }
    >
      {skill && <SkillMeta skill={skill} />}
      {description.text && (
        <SafeMarkdown
          content={description.text}
          lang={description.lang}
          className={BODY_CLS}
          renderText={renderText}
        />
      )}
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
