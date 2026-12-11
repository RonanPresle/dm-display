import type { SharedRules } from "@dm-display/shared";
import { useEffect, useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { fr } from "../i18n/catalog";
import { SafeMarkdown } from "./SafeMarkdown";

export type RulesDrawerProps = {
  rules: SharedRules;
  /** The `/api/rules` load error, shown above the rules. */
  error?: string | null;
  onClose: () => void;
};

const BACKDROP =
  "fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-slate-950/70 p-0 backdrop-blur-xs";
const PANEL =
  "flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 text-slate-100 shadow-2xl";
const CARD = "rounded-lg border border-slate-800 bg-slate-950/60";
const HEADER =
  "flex items-center justify-between border-b border-slate-800 px-4 py-3";
const BADGE = "rounded bg-slate-800 px-1.5 py-0.5 text-xs text-amber-300";
const BTN = "rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs";
const PILL = "rounded-full border px-2.5 py-0.5 text-xs font-medium";
const PILL_ON = `${PILL} border-amber-400 bg-amber-400/20 text-amber-200`;
const PILL_OFF = `${PILL} border-slate-700 bg-slate-800 text-slate-300`;
const INPUT =
  "flex-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-500";
const NO_RULES =
  "No rules found in DATA_DIR/common/rules. Add states.json or qualities.json and click Refresh.";

/** A rules load failure, inside the Pages and drawer that show rules. */
export function RulesError({ error }: { error: string }) {
  return (
    <p
      role="alert"
      className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200"
    >
      {fr.rules.unavailable(error)}
    </p>
  );
}

const cmp = (a: string, b: string) => a.localeCompare(b);
const byName = (a: { name: string }, b: { name: string }) =>
  cmp(a.name, b.name);

export function RulesDrawer({ rules, error, onClose }: RulesDrawerProps) {
  const [selectedType, setSelectedType] = useState<string | null>(null);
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

  const categories = Object.values(rules).toSorted(
    (a, b) => cmp(a.label, b.label) || cmp(a.type, b.type),
  );
  const allRules = categories.flatMap((cat) =>
    cat.entries
      .toSorted(byName)
      .map((entry) => ({ ...entry, type: cat.type, typeLabel: cat.label })),
  );
  const activeType = categories.some((c) => c.type === selectedType)
    ? selectedType
    : null;
  const needle = query.trim().toLowerCase();
  const visible = allRules.filter(
    (rule) =>
      (activeType === null || rule.type === activeType) &&
      (needle === "" ||
        rule.name.toLowerCase().includes(needle) ||
        rule.description.toLowerCase().includes(needle)),
  );

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is handled by the shell's Overlay stack
    <dialog
      ref={dialogRef}
      open
      aria-modal="true"
      aria-label="Rules reference"
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      <div className={PANEL}>
        <div className={HEADER}>
          <h2 className="text-base font-semibold">Rules</h2>
          <button
            type="button"
            aria-label="Close rules"
            onClick={onClose}
            className={BTN}
          >
            ×
          </button>
        </div>
        {error && (
          <div className="px-4 pt-3">
            <RulesError error={error} />
          </div>
        )}
        {allRules.length > 0 && (
          <div className="space-y-2 border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <input
                type="search"
                aria-label="Search rules"
                placeholder="Search rules by name or description…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={INPUT}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className={BTN}
                >
                  Clear
                </button>
              )}
            </div>
            <fieldset
              aria-label="Filter by rule type"
              className="flex flex-wrap gap-1.5"
            >
              <button
                type="button"
                key="__all__"
                aria-pressed={activeType === null}
                onClick={() => setSelectedType(null)}
                className={activeType === null ? PILL_ON : PILL_OFF}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={`cat:${cat.type}`}
                  aria-pressed={activeType === cat.type}
                  onClick={() => setSelectedType(cat.type)}
                  className={activeType === cat.type ? PILL_ON : PILL_OFF}
                >
                  {cat.label}
                </button>
              ))}
            </fieldset>
          </div>
        )}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {allRules.length === 0 ? (
            <p className={`${CARD} p-4 text-sm text-slate-400`}>{NO_RULES}</p>
          ) : visible.length === 0 ? (
            <div className={`${CARD} space-y-2 p-4 text-sm text-slate-400`}>
              <p>No rules match the current filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedType(null);
                  setQuery("");
                }}
                className={BTN}
              >
                Clear filters
              </button>
            </div>
          ) : (
            visible.map((rule) => (
              <article
                key={`${rule.type}:${rule.id}`}
                className={`${CARD} p-3`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold">{rule.name}</h3>
                  <span className={BADGE}>{rule.typeLabel}</span>
                </div>
                <SafeMarkdown
                  content={rule.description}
                  className="mt-2 text-xs"
                />
              </article>
            ))
          )}
        </div>
      </div>
    </dialog>
  );
}
