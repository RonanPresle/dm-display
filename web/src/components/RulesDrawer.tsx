import type { SharedRules } from "@dm-display/shared";
import { createElement as h, useEffect, useRef, useState } from "react";
import { SafeMarkdown } from "./SafeMarkdown";
export type RulesDrawerProps = { rules: SharedRules; onClose: () => void };
const BG =
  "fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-slate-950/70 p-0 backdrop-blur-xs";
const PANEL =
  "flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 text-slate-100 shadow-2xl";
const BOX = "rounded-lg border border-slate-800 bg-slate-950/60";
const BAR = "border-b border-slate-800 px-4 py-3";
const BADGE = "rounded bg-slate-800 px-1.5 py-0.5 text-xs text-amber-300";
const P = "cursor-pointer rounded-full border px-2.5 py-1 text-xs";
const ON = `${P} border-amber-400 bg-amber-500/20 text-amber-200`;
const OFF = `${P} border-slate-700 bg-slate-800 text-slate-300`;
const IN = "w-full rounded border border-slate-700 bg-slate-950 p-1.5 text-sm";
const B = "rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs";
const W = "flex flex-wrap gap-1.5";
const FG = { "aria-label": "Filter by rule type", className: W };
const DLG = { open: true, "aria-modal": true, tabIndex: -1, className: BG };
const SEARCH = { type: "search", "aria-label": "Search rules", className: IN };
const P0 = { type: "button", "aria-pressed": false, className: OFF } as const;
const P1 = { type: "button", "aria-pressed": true, className: ON } as const;
const NO_RULES =
  "No rules found in DATA_DIR/rules. Add a <type>.json file and click Refresh.";
const INIT = { type: "all", query: "" };
const cmp = (a: string, b: string) => a.localeCompare(b);
const byN = (a: { name: string }, b: { name: string }) => cmp(a.name, b.name);
const btn = (t: string, onClick: () => void, a?: string) =>
  h("button", { type: "button", "aria-label": a, onClick, className: B }, t);
export function RulesDrawer({ rules, onClose }: RulesDrawerProps) {
  const [{ type, query }, setF] = useState(INIT);
  const dRef = useRef<HTMLDialogElement>(null);
  const sRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const p = document.activeElement;
    (sRef.current ?? dRef.current)?.focus();
    return () => void (p instanceof HTMLElement && p.isConnected && p.focus());
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const cats = Object.values(rules).toSorted(
    (a, b) => cmp(a.label, b.label) || cmp(a.type, b.type),
  );
  const act = cats.some((c) => c.type === type) ? type : "all";
  const q = query.trim().toLowerCase();
  const all = cats.flatMap((c) =>
    c.entries.toSorted(byN).map((e) => ({ ...e, t: c.type, l: c.label })),
  );
  const shown = all.filter((r) => {
    const s = `${r.name}\0${r.description}`.toLowerCase();
    return (act === "all" || r.t === act) && (!q || s.includes(q));
  });
  const set = (p: Partial<typeof INIT>) => setF((f) => ({ ...f, ...p }));
  const pills = [{ type: "all", label: "All" }, ...cats].map((c) => {
    const p = { key: c.type, ...(act === c.type ? P1 : P0) };
    return h("button", { ...p, onClick: () => set({ type: c.type }) }, c.label);
  });
  const body = shown.length ? (
    shown.map((r) => (
      <article key={`${r.t}:${r.id}`} className={`${BOX} p-3`}>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold">{r.name}</h3>
          <span className={BADGE}>{r.l}</span>
        </div>
        <SafeMarkdown content={r.description} className="mt-2 text-xs" />
      </article>
    ))
  ) : (
    <div className={`${BOX} space-y-2 p-4 text-sm text-slate-400`}>
      <p>{all.length ? "No rules match the current filter." : NO_RULES}</p>
      {all.length > 0 && btn("Clear filters", () => setF(INIT))}
    </div>
  );
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- keyboard dismiss is handled via window Escape listener
    <dialog
      ref={dRef}
      aria-label="Rules reference"
      {...DLG}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={PANEL}>
        <div className={`${BAR} flex items-center justify-between`}>
          <h2 className="text-base font-semibold">Rules</h2>
          {btn("×", onClose, "Close rules")}
        </div>
        {all.length > 0 && (
          <div className={`${BAR} space-y-2`}>
            <div className="flex items-center gap-2">
              <input
                ref={sRef}
                {...SEARCH}
                placeholder="Search rules by name or description…"
                value={query}
                onChange={(e) => set({ query: e.target.value })}
              />
              {query && btn("Clear", () => set({ query: "" }), "Clear search")}
            </div>
            <fieldset {...FG}>{pills}</fieldset>
          </div>
        )}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">{body}</div>
      </div>
    </dialog>
  );
}
