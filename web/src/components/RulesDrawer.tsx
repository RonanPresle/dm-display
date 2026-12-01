import type { SharedRules } from "@dm-display/shared";
import { useEffect, useRef, useState } from "react";
import { SafeMarkdown } from "./SafeMarkdown";

export type RulesDrawerProps = { rules: SharedRules; onClose: () => void };

const BACKDROP =
  "fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-slate-950/70 p-0 backdrop-blur-xs";
const PANEL =
  "flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 text-slate-100 shadow-2xl";
const CARD = "rounded-lg border border-slate-800 bg-slate-950/60 p-3";
const BADGE =
  "shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300";
const PILL =
  "cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition";
const PILL_ON = "border-amber-400 bg-amber-500/20 text-amber-200";
const PILL_OFF =
  "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700";
const INPUT =
  "w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none";
const BTN =
  "shrink-0 cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700";
const EMPTY =
  "rounded-lg border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-400";
const NO_RULES =
  "No rules found in DATA_DIR/rules. Add a <type>.json file and click Refresh.";

export function RulesDrawer({ rules, onClose }: RulesDrawerProps) {
  const [selectedType, setSelectedType] = useState("all");
  const [query, setQuery] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const prev = document.activeElement;
    (searchRef.current ?? dialogRef.current)?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const categories = Object.values(rules).toSorted(
    (a, b) => a.label.localeCompare(b.label) || a.type.localeCompare(b.type),
  );
  const allItems = categories.flatMap((c) =>
    c.entries
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map((entry) => ({ type: c.type, label: c.label, entry })),
  );
  const activeType = categories.some((c) => c.type === selectedType)
    ? selectedType
    : "all";
  const needle = query.trim().toLowerCase();
  const filtered = allItems.filter(
    ({ type, entry }) =>
      (activeType === "all" || type === activeType) &&
      (!needle ||
        entry.name.toLowerCase().includes(needle) ||
        entry.description.toLowerCase().includes(needle)),
  );

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- keyboard dismiss is handled via window Escape listener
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
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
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
        {allItems.length > 0 && (
          <div className="space-y-2 border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <input
                ref={searchRef}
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
              className="m-0 flex flex-wrap gap-1.5 border-0 p-0"
            >
              {[{ type: "all", label: "All" }, ...categories].map((c) => (
                <button
                  key={c.type}
                  type="button"
                  aria-pressed={activeType === c.type}
                  onClick={() => setSelectedType(c.type)}
                  className={`${PILL} ${activeType === c.type ? PILL_ON : PILL_OFF}`}
                >
                  {c.label}
                </button>
              ))}
            </fieldset>
          </div>
        )}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {allItems.length === 0 ? (
            <p className={EMPTY}>{NO_RULES}</p>
          ) : filtered.length === 0 ? (
            <div className={`${EMPTY} space-y-2`}>
              <p>No rules match the current filter.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedType("all");
                }}
                className={BTN}
              >
                Clear filters
              </button>
            </div>
          ) : (
            filtered.map(({ type, label, entry }) => (
              <article key={`${type}:${entry.id}`} className={CARD}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-100">
                    {entry.name}
                  </h3>
                  <span className={BADGE}>{label}</span>
                </div>
                <SafeMarkdown
                  content={entry.description}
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
