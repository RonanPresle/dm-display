import type {
  CriticalInjury,
  SharedRules,
  SkillEntry,
} from "@dm-display/shared";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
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
import type { RuleLookup } from "../utils/ruleLookup";
import { highlightFirst } from "../utils/highlightFirst";
import { listRules, matchesRule, type ListedRule } from "../utils/ruleSearch";
import { CritTable } from "./CritTable";
import { OnlyBadge } from "./OnlyBadge";
import { ResourceError } from "./ResourceError";
import { RuleOrigin } from "./RuleOrigin";
import { SafeMarkdown } from "./SafeMarkdown";
import { SkillMeta } from "./SkillMeta";
import { Button } from "./ui/Button";
import { Foldable } from "./ui/Foldable";
import { FilterBar, ListEmpty } from "./ui/FilterBar";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Tag } from "./ui/Tag";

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
};

// Below the header: it fills the shell's content area, not the viewport.
const BACKDROP =
  "absolute inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-neutral-900/30 p-0";
const PANEL =
  "flex h-full w-[520px] max-w-full flex-col border-l border-divider bg-bg text-text shadow-(--shadow-lg)";
const FALLBACK =
  "inline-flex items-center rounded-[calc(var(--radius-md)*0.75)] bg-neutral-100 px-[7px] py-px text-[11px] tracking-[0.02em] text-neutral-800";

/** A rules load failure, inside the Pages and drawer that show rules. */
export function RulesError({ error }: { error: string }) {
  const { tx } = useCatalog();
  return <ResourceError message={tx.rules.unavailable(error)} />;
}

type RuleCardProps = {
  rule: ListedRule;
  tag: string | null;
  highlighted: boolean;
  skill?: SkillEntry;
};

/** The name, its Only badge and the search tag: the first row of a card header. */
function RuleNameRow(p: RuleCardProps & { as: "h3" | "span" }) {
  const { rule, tag, skill, as: Name } = p;
  return (
    <span className="flex items-baseline justify-between gap-2">
      <Name
        lang={rule.name.lang}
        className="min-w-0 font-heading text-[18px] font-(--font-heading-weight)"
      >
        {rule.name.text}
      </Name>
      <span className="flex shrink-0 items-center gap-1.5">
        <OnlyBadge
          picks={
            rule.description.text ? [rule.name, rule.description] : [rule.name]
          }
          className={FALLBACK}
        />
        {tag && <Tag variant="accent">{tag}</Tag>}
        {!skill && <RuleOrigin source={rule.source} />}
      </span>
    </span>
  );
}

function RuleDescription({ rule }: { rule: ListedRule }) {
  if (!rule.description.text) return null;
  return (
    <SafeMarkdown
      content={rule.description.text}
      lang={rule.description.lang}
      className="text-[13px] leading-normal"
    />
  );
}

/** A Rule card; a Skill's folds its description away (canvas folded Skill card). */
function RuleCard(p: RuleCardProps) {
  const { rule, highlighted, skill } = p;
  const border = highlighted ? "border-accent" : "border-divider";
  if (skill)
    return (
      <article
        data-highlighted={highlighted ? "true" : undefined}
        className={`flex flex-col rounded-md border ${border}`}
      >
        <Foldable
          level={3}
          defaultOpen={highlighted}
          header={
            <>
              <RuleNameRow {...p} as="span" />
              <SkillMeta skill={skill} />
            </>
          }
          bodyClassName="px-3 pb-2.5"
        >
          <RuleDescription rule={rule} />
        </Foldable>
      </article>
    );
  return (
    <article
      data-highlighted={highlighted ? "true" : undefined}
      className={`flex flex-col gap-1 rounded-md border px-3 py-2.5 ${border}`}
    >
      <RuleNameRow {...p} as="h3" />
      <RuleDescription rule={rule} />
    </article>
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
};

/** The selected block: its entries or table, or the matching empty state. */
function RulesBody(p: RulesBodyProps) {
  const { tx } = useCatalog();
  if (!p.hasBlock) return <ListEmpty message={tx.rules.empty} />;
  if (p.shown === 0)
    return <ListEmpty message={tx.rules.noMatch} onClear={p.onClear} />;
  if (p.isCrit)
    return (
      <CritTable table={p.table} rows={p.critRows} ruleLookup={p.ruleLookup} />
    );
  return p.visible.map((rule) => (
    <RuleCard
      key={ruleKey(rule)}
      rule={rule}
      tag={p.tag}
      highlighted={ruleKey(rule) === p.highlight}
      skill={
        rule.type === "skills" ? p.ruleLookup.getSkill(rule.id) : undefined
      }
    />
  ));
}

const isRuleChip = (type: string): type is RuleChip =>
  RULE_CHIPS.some((chip) => chip === type);

/** The Rules, one block at a time, opened on the last chip used (canvas Rules drawer). */
export function RulesDrawer({
  focus,
  rules,
  criticalInjuries,
  ruleLookup,
  error,
  onClose,
}: RulesDrawerProps) {
  const { tx, language } = useCatalog();
  const { categories, rules: allRules } = listRules(rules, language);
  // The go-to highlight is an ordinary search state: any edit or chip change drops it.
  const [search, setSearch] = useState(() => rulesStartState(focus, allRules));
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
  const tag =
    chipType && chipType !== "criticalInjuries" ? tx.rules.tag[chipType] : null;

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is handled by the shell's Overlay stack
    <dialog
      ref={dialogRef}
      open
      aria-modal="true"
      aria-label={tx.shell.rules}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      <div className={PANEL}>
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
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-5 pt-3.5 pb-7">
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
          />
        </div>
      </div>
    </dialog>
  );
}
