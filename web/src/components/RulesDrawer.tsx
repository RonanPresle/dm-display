import type { SharedRules } from "@dm-display/shared";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import {
  RULE_CHIPS,
  loadRuleChip,
  saveRuleChip,
  type RuleChip,
} from "../utils/ruleChipPrefs";
import { listRules, matchesRule } from "../utils/ruleSearch";
import { OnlyBadge } from "./OnlyBadge";
import { ResourceError } from "./ResourceError";
import { SafeMarkdown } from "./SafeMarkdown";
import { Button } from "./ui/Button";
import { FilterBar, ListEmpty } from "./ui/FilterBar";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Tag } from "./ui/Tag";

export type RulesDrawerProps = {
  rules: SharedRules;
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

const isRuleChip = (type: string): type is RuleChip =>
  RULE_CHIPS.some((chip) => chip === type);

/** The Rules, one block at a time, opened on the last chip used (canvas Rules drawer). */
export function RulesDrawer({ rules, error, onClose }: RulesDrawerProps) {
  const { tx, language } = useCatalog();
  const [chip, setChip] = useState(() => loadRuleChip());
  const [query, setQuery] = useState("");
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

  const { categories, rules: allRules } = listRules(rules, language);
  // A block with no entries has no chip: fall back to the first one shown.
  const selected = categories.find((c) => c.type === chip) ?? categories[0];
  const visible = selected
    ? allRules.filter((rule) => matchesRule(rule, selected.type, query))
    : [];
  const selectChip = (type: string) => {
    if (!isRuleChip(type)) return;
    setChip(type);
    saveRuleChip(type);
  };
  const chipType = selected && isRuleChip(selected.type) && selected.type;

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
                  options={categories.map((c) => ({
                    value: c.type,
                    label: c.label,
                  }))}
                  onChange={selectChip}
                />
              }
              filtered={query !== ""}
              onClear={() => setQuery("")}
              count={chipType ? tx.rules.count[chipType](visible.length) : ""}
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
          {!selected ? (
            <ListEmpty message={tx.rules.empty} />
          ) : visible.length === 0 ? (
            <ListEmpty
              message={tx.rules.noMatch}
              onClear={() => setQuery("")}
            />
          ) : (
            visible.map((rule) => (
              <article
                key={`${rule.type}:${rule.id}`}
                className="flex flex-col gap-1 rounded-md border border-divider px-3 py-2.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3
                    lang={rule.name.lang}
                    className="font-heading text-[18px] font-(--font-heading-weight)"
                  >
                    {rule.name.text}
                  </h3>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <OnlyBadge
                      picks={[rule.name, rule.description]}
                      className={FALLBACK}
                    />
                    {chipType && (
                      <Tag variant="accent">{tx.rules.tag[chipType]}</Tag>
                    )}
                  </span>
                </div>
                <SafeMarkdown
                  content={rule.description.text}
                  lang={rule.description.lang}
                  className="text-[13px] leading-normal"
                />
              </article>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
