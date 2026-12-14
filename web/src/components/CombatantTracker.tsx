import { useState } from "react";
import type { Catalog } from "../i18n/catalog";
import { trackerMax } from "../utils/combatState";

const STEP_BTN =
  "h-7 w-7 rounded border border-slate-700 bg-slate-950 text-sm font-medium text-slate-100 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-40";
const NUM_CLS =
  "h-7 w-12 rounded border border-transparent text-center text-xs tabular-nums text-slate-100 hover:border-slate-600";
const NUM_INPUT =
  "h-7 w-14 rounded border border-amber-400 bg-slate-950 px-1.5 text-center text-xs text-slate-100 focus:outline-none";

type TrackerProps = {
  label: Catalog["combat"]["wounds"];
  value: number;
  threshold: number;
  onChange: (value: number) => void;
};

function TrackerBar({
  value,
  threshold,
  label,
}: Omit<TrackerProps, "onChange">) {
  const max = trackerMax(threshold);
  const over = value > threshold;
  const fill = over
    ? "[&::-webkit-progress-value]:bg-rose-500 [&::-moz-progress-bar]:bg-rose-500"
    : "[&::-webkit-progress-value]:bg-amber-400 [&::-moz-progress-bar]:bg-amber-400";
  return (
    <progress
      aria-label={label.name}
      value={value}
      max={max}
      className={`h-1.5 min-w-10 flex-1 appearance-none overflow-hidden rounded-full bg-slate-800 [&::-webkit-progress-bar]:bg-slate-800 ${fill}`}
    />
  );
}

function EditableNumber(props: {
  name: string;
  value: number;
  onCommit: (raw: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <button
        type="button"
        aria-label={props.name}
        onClick={() => setDraft(String(props.value))}
        className={NUM_CLS}
      >
        {props.value}
      </button>
    );
  }
  const commit = () => {
    props.onCommit(draft);
    setDraft(null);
  };
  return (
    <input
      type="number"
      aria-label={props.name}
      // oxlint-disable-next-line jsx-a11y/no-autofocus -- opened by an explicit click
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setDraft(null);
      }}
      className={NUM_INPUT}
    />
  );
}

/** Wounds / strain counter: bar, − / +, and a number that turns into a field on click. */
export function StatTracker({
  label,
  value,
  threshold,
  onChange,
}: TrackerProps) {
  const max = trackerMax(threshold);
  const set = (next: number) => onChange(Math.min(max, Math.max(0, next)));
  const commitRaw = (raw: string) => {
    const typed = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(typed)) set(Math.trunc(typed));
  };
  return (
    <div className="flex items-center gap-2 text-xs text-slate-300">
      <span className="w-14 font-medium">{label.name}</span>
      <button
        type="button"
        aria-label={label.decrease}
        disabled={value <= 0}
        onClick={() => set(value - 1)}
        className={STEP_BTN}
      >
        {"−"}
      </button>
      <EditableNumber name={label.name} value={value} onCommit={commitRaw} />
      <span className="text-slate-400">{`/ ${threshold}`}</span>
      <button
        type="button"
        aria-label={label.increase}
        disabled={value >= max}
        onClick={() => set(value + 1)}
        className={STEP_BTN}
      >
        {"+"}
      </button>
      <TrackerBar value={value} threshold={threshold} label={label} />
    </div>
  );
}
