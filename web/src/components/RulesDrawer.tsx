import type {
  CriticalInjury,
  SharedRules,
  SkillEntry,
} from "@dm-display/shared";
import { Copy, Pencil, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useOverlay } from "../hooks/useOverlay";
import type { RuleKind } from "../api/client";
import { useCatalog } from "../i18n/useCatalog";
import {
  RULE_CHIPS,
  saveRuleChip,
  type RuleChip,
} from "../utils/ruleChipPrefs";
import {
  dropHighlight,
  ruleKey,
  rulesStartState,
  type RulesFocus,
} from "../utils/rulesFocus";
import { searchCritRows } from "../utils/criticalInjuries";
import type { RuleEditorTarget } from "../utils/ruleEditorTarget";
import type { RuleLookup } from "../utils/ruleLookup";
import { highlightFirst } from "../utils/highlightFirst";
import { listRules, matchesRule, type ListedRule } from "../utils/ruleSearch";
import { CritTable } from "./CritTable";
import { OnlyBadge } from "./OnlyBadge";
import { ResourceError } from "./ResourceError";
import { RuleOrigin } from "./RuleOrigin";
import { MarkdownReader, type ReferenceRenderer } from "./MarkdownReader";
import { useRuleReferences } from "./RuleReference";
import { SkillMeta } from "./SkillMeta";
import { Button } from "./ui/Button";
import { Foldable } from "./ui/Foldable";
import { FilterBar, ListEmpty } from "./ui/FilterBar";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Tag } from "./ui/Tag";
import { SIDE_BACKDROP, SIDE_PANEL } from "./ui/sidePanel";

export type RulesDrawerProps = {
  /** The entry a go-to link opened the drawer on; null for the ordinary open. */
  focus: RulesFocus | null;
  rules: SharedRules;
  /** The Critical injury table; empty when missing or invalid, which hides its block. */
  criticalInjuries: readonly CriticalInjury[];
  /** Resolves the Conditions the table's texts name. */
  ruleLookup: RuleLookup;
  /** The `/api/rules` load error, shown above the rules. */
  error: string | null;
  onClose: () => void;
  /** The Rule just saved: its block opens on it. Each save is a new object. */
  saved: RulesFocus | null;
  onOpenEditor: (target: RuleEditorTarget) => void;
};

const FALLBACK =
  "inline-flex items-center rounded-[calc(var(--radius-md)*0.75)] bg-neutral-100 px-[7px] py-px text-[11px] tracking-[0.02em] text-neutral-800";

/** A rules load failure, inside the Pages and drawer that show rules. */
export function RulesError({ error }: { error: string }) {
  const { tx } = useCatalog();
  return <ResourceError message={tx.rules.unavailable(error)} />;
}

type NameRowProps = {
  rule: ListedRule;
  tag: string | null;
  /** The name's element: an h3, or a span inside a Foldable's heading. */
  as: "h3" | "span";
  /** Prefix of the ids a Foldable points at: `<id>-name` and `<id>-tags`. */
  id: string;
  /** Badges after the search tag. */
  children?: ReactNode;
};

/** The name, its Only badge and the search tag: the first row of a card header. */
function RuleNameRow({ rule, tag, as: Name, id, children }: NameRowProps) {
  return (
    <span className="flex items-baseline justify-between gap-2">
      <Name
        id={`${id}-name`}
        lang={rule.name.lang}
        className="min-w-0 font-heading text-[18px] font-(--font-heading-weight)"
      >
        {rule.name.text}
      </Name>
      <span id={`${id}-tags`} className="flex shrink-0 items-center gap-1.5">
        <OnlyBadge
          picks={
            rule.description.text ? [rule.name, rule.description] : [rule.name]
          }
          className={FALLBACK}
        />
        {tag && <Tag variant="accent">{tag}</Tag>}
        {children}
      </span>
    </span>
  );
}

type DescriptionProps = {
  rule: ListedRule;
  renderReference: ReferenceRenderer;
};

function RuleDescription({ rule, renderReference }: DescriptionProps) {
  if (!rule.description.text) return null;
  return (
    <MarkdownReader
      content={rule.description.text}
      lang={rule.description.lang}
      className="text-[13px] leading-normal"
      renderReference={renderReference}
      markUnresolved={false}
    />
  );
}

const isRuleKind = (type: string): type is RuleKind =>
  type === "states" || type === "qualities" || type === "skills";

/** The kind of Rule a chip lists; null for the Critical injury table. */
const ruleKindOf = (chip: { type: string } | undefined) =>
  chip && isRuleKind(chip.type) ? chip.type : null;

type RuleActionsProps = {
  rule: ListedRule;
  onOpenEditor: (target: RuleEditorTarget) => void;
};

/** Edit on a Custom Rule, Duplicate on every one. */
function RuleActions({ rule, onOpenEditor }: RuleActionsProps) {
  const { tx } = useCatalog();
  const { type, id, source } = rule;
  if (!isRuleKind(type)) return null;
  const edit = tx.talentEditor.editOf(rule.name.text);
  const duplicate = tx.ruleEditor.duplicateOf(rule.name.text);
  return (
    <>
      {!source && (
        <Button
          variant="icon"
          icon={Pencil}
          aria-label={edit}
          title={edit}
          onClick={() => onOpenEditor({ mode: "edit", kind: type, id })}
          className="size-7"
        />
      )}
      <Button
        variant="icon"
        icon={Copy}
        aria-label={duplicate}
        title={duplicate}
        onClick={() =>
          onOpenEditor({ mode: "create", kind: type, sourceId: id })
        }
        className="size-7"
      />
    </>
  );
}

/** A card's border, accented when it is the go-to target. */
function RuleArticle(p: {
  highlighted: boolean;
  className: string;
  children: ReactNode;
}) {
  const border = p.highlighted ? "border-accent" : "border-divider";
  return (
    <article
      data-highlighted={p.highlighted ? "true" : undefined}
      className={`flex flex-col rounded-md border ${border} ${p.className}`}
    >
      {p.children}
    </article>
  );
}

type CardProps = DescriptionProps & {
  onOpenEditor: (target: RuleEditorTarget) => void;
  tag: string | null;
  highlighted: boolean;
};

/** A Skill card, folded but for the go-to target (canvas folded Skill card). */
function SkillCard({
  rule,
  tag,
  highlighted,
  skill,
  renderReference,
  onOpenEditor,
}: CardProps & { skill: SkillEntry | undefined }) {
  const id = useId();
  return (
    <RuleArticle highlighted={highlighted} className="">
      <Foldable
        labelledBy={`${id}-name`}
        describedBy={`${id}-tags ${id}-meta`}
        defaultOpen={highlighted}
        title={<RuleNameRow rule={rule} tag={tag} as="span" id={id} />}
        subtitle={
          <span id={`${id}-meta`}>
            {skill ? (
              <SkillMeta skill={skill} />
            ) : (
              <RuleOrigin source={rule.source} />
            )}
          </span>
        }
      >
        <div className="px-3 pb-2.5">
          <RuleDescription rule={rule} renderReference={renderReference} />
        </div>
      </Foldable>
      <div className="flex justify-end gap-1.5 px-3 pb-2">
        <RuleActions rule={rule} onOpenEditor={onOpenEditor} />
      </div>
    </RuleArticle>
  );
}

/** A State or quality card: always unfolded. */
function RuleCard(p: CardProps) {
  const { rule, tag, highlighted, renderReference } = p;
  const id = useId();
  return (
    <RuleArticle highlighted={highlighted} className="gap-1 px-3 py-2.5">
      <RuleNameRow rule={rule} tag={tag} as="h3" id={id}>
        <RuleOrigin source={rule.source} />
        <RuleActions rule={rule} onOpenEditor={p.onOpenEditor} />
      </RuleNameRow>
      <RuleDescription rule={rule} renderReference={renderReference} />
    </RuleArticle>
  );
}

type RulesBodyProps = {
  hasBlock: boolean;
  isCrit: boolean;
  shown: number;
  visible: ListedRule[];
  critRows: CriticalInjury[];
  table: readonly CriticalInjury[];
  ruleLookup: RuleLookup;
  tag: string | null;
  highlight: string | null;
  onClear: () => void;
  onOpenEditor: (target: RuleEditorTarget) => void;
};

/** The selected block: its entries or table, or the matching empty state. */
function RulesBody(p: RulesBodyProps) {
  const renderReference = useRuleReferences(p.ruleLookup);
  const { tx } = useCatalog();
  if (!p.hasBlock) return <ListEmpty message={tx.rules.empty} />;
  if (p.shown === 0)
    return <ListEmpty message={tx.rules.noMatch} onClear={p.onClear} />;
  if (p.isCrit)
    return (
      <CritTable table={p.table} rows={p.critRows} ruleLookup={p.ruleLookup} />
    );
  return p.visible.map((rule) => {
    const card = {
      rule,
      tag: p.tag,
      highlighted: ruleKey(rule) === p.highlight,
      renderReference,
      onOpenEditor: p.onOpenEditor,
    };
    return rule.type === "skills" ? (
      <SkillCard
        key={ruleKey(rule)}
        {...card}
        skill={p.ruleLookup.getSkill(rule.id)}
      />
    ) : (
      <RuleCard key={ruleKey(rule)} {...card} />
    );
  });
}

const isRuleChip = (type: string): type is RuleChip =>
  RULE_CHIPS.some((chip) => chip === type);

/**
 * The drawer's search state. The go-to and saved highlights are ordinary
 * search state: any edit or chip change drops them.
 */
function useDrawerSearch(
  focus: RulesFocus | null,
  saved: RulesFocus | null,
  rules: readonly ListedRule[],
) {
  const [search, setSearch] = useState(() => rulesStartState(focus, rules));
  const [seen, setSeen] = useState(saved);
  if (saved !== seen) {
    setSeen(saved);
    if (saved)
      setSearch({ chip: saved.type, query: "", highlight: ruleKey(saved) });
  }
  return [search, setSearch] as const;
}

type NewRuleButtonProps = {
  /** The chip selected; the Critical injury table offers nothing new. */
  kind: RuleKind | null;
  onOpenEditor: (target: RuleEditorTarget) => void;
};

function NewRuleButton({ kind, onOpenEditor }: NewRuleButtonProps) {
  const { tx } = useCatalog();
  if (!kind) return null;
  return (
    <Button
      variant="primary"
      className="h-[34px]"
      onClick={() => onOpenEditor({ mode: "create", kind, sourceId: null })}
    >
      {tx.ruleEditor.newRule[kind]}
    </Button>
  );
}

/** The Rules, one block at a time, opened on the last chip used (canvas Rules drawer). */
export function RulesDrawer({
  focus,
  rules,
  criticalInjuries,
  ruleLookup,
  error,
  onClose,
  saved,
  onOpenEditor,
}: RulesDrawerProps) {
  const { tx, language } = useCatalog();
  const { categories, rules: allRules } = listRules(rules, language);
  const [search, setSearch] = useDrawerSearch(focus, saved, allRules);
  const { chip, query, highlight } = search;
  const setQuery = (next: string) =>
    setSearch((s) => ({ ...dropHighlight(s), query: next }));
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const prev = document.activeElement;
    // The drawer itself takes focus, not its search, so `R` can close it.
    dialogRef.current?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);

  // The saved Rule comes first: show it, wherever the list was scrolled.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (saved && listRef.current) listRef.current.scrollTop = 0;
  }, [saved]);

  useOverlay(true, onClose);

  // A block with no entries has no chip: fall back to the first one shown.
  const chips = [
    ...categories.map(({ type, label }) => ({ type, label })),
    ...(criticalInjuries.length > 0
      ? [{ type: "criticalInjuries", label: tx.rules.criticalInjuries }]
      : []),
  ];
  const selected = chips.find((c) => c.type === chip) ?? chips[0];
  const isCrit = selected?.type === "criticalInjuries";
  const visible = selected
    ? highlightFirst(
        allRules.filter((rule) => matchesRule(rule, selected.type, query)),
        ruleKey,
        highlight,
      )
    : [];
  const critRows = isCrit ? searchCritRows(criticalInjuries, query) : [];
  const shown = isCrit ? critRows.length : visible.length;
  const selectChip = (type: string) => {
    if (!isRuleChip(type)) return;
    setSearch((s) => ({ ...dropHighlight(s), chip: type }));
    saveRuleChip(type);
  };
  const chipType = selected && isRuleChip(selected.type) && selected.type;
  const kind = ruleKindOf(selected);
  const tag = kind ? tx.rules.tag[kind] : null;

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is handled by the shell's Overlay stack
    <dialog
      ref={dialogRef}
      open
      aria-modal="true"
      aria-label={tx.shell.rules}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`${SIDE_BACKDROP} z-50`}
    >
      <div className={`${SIDE_PANEL} w-[520px]`}>
        <div className="flex flex-none items-start gap-2.5 border-b border-divider px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <FilterBar
              title={tx.shell.rules}
              search={{
                name: "rules",
                label: tx.rules.search,
                placeholder: tx.rules.searchPlaceholder,
                value: query,
                onChange: setQuery,
              }}
              controls={
                <SegmentedControl
                  label={tx.rules.filterByType}
                  value={selected?.type ?? ""}
                  options={chips.map((c) => ({
                    value: c.type,
                    label: c.label,
                  }))}
                  onChange={selectChip}
                />
              }
              filtered={query !== ""}
              onClear={() => setQuery("")}
              count={chipType ? tx.rules.count[chipType](shown) : ""}
              action={<NewRuleButton kind={kind} onOpenEditor={onOpenEditor} />}
            />
          </div>
          <Button
            variant="icon"
            icon={X}
            aria-label={tx.rules.close}
            onClick={onClose}
            className="size-8 flex-none"
          />
        </div>
        <div
          ref={listRef}
          className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-5 pt-3.5 pb-7"
        >
          {error && <RulesError error={error} />}
          <RulesBody
            hasBlock={selected !== undefined}
            isCrit={isCrit}
            shown={shown}
            visible={visible}
            critRows={critRows}
            table={criticalInjuries}
            ruleLookup={ruleLookup}
            tag={tag}
            highlight={highlight}
            onClear={() => setQuery("")}
            onOpenEditor={onOpenEditor}
          />
        </div>
      </div>
    </dialog>
  );
}
