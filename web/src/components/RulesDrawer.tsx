import type { SharedRules } from "@dm-display/shared";
import { SafeMarkdown } from "./SafeMarkdown";

export type RulesDrawerProps = { rules: SharedRules; onClose: () => void };

const BACKDROP =
  "fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-slate-950/70 p-0 backdrop-blur-xs";
const PANEL =
  "flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 text-slate-100 shadow-2xl";
const CARD = "rounded-lg border border-slate-800 bg-slate-950/60 p-3";
const BADGE =
  "shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300";
const EMPTY =
  "rounded-lg border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-400";
const NO_RULES =
  "No rules found in DATA_DIR/rules. Add a <type>.json file and click Refresh.";

export function RulesDrawer({ rules }: RulesDrawerProps) {
  const categories = Object.values(rules).toSorted(
    (a, b) => a.label.localeCompare(b.label) || a.type.localeCompare(b.type),
  );
  const items = categories.flatMap((c) =>
    c.entries
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map((entry) => ({ type: c.type, label: c.label, entry })),
  );

  return (
    <dialog
      open
      aria-modal="true"
      aria-label="Rules reference"
      className={BACKDROP}
    >
      <div className={PANEL}>
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <h2 className="text-base font-semibold">Rules</h2>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {items.length === 0 ? (
            <p className={EMPTY}>{NO_RULES}</p>
          ) : (
            items.map(({ type, label, entry }) => (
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
