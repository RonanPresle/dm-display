import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { Catalog } from "../i18n/catalog";
import { trackerMax } from "../utils/combatState";

const STEP_BTN =
  "grid size-[26px] cursor-pointer place-items-center rounded-sm border border-divider bg-transparent p-0 text-text disabled:cursor-not-allowed disabled:opacity-45";
const NUM_BTN =
  "min-w-[52px] cursor-text border-0 bg-transparent p-0 text-center font-heading text-xl leading-none tabular-nums";
const NUM_INPUT =
  "w-[52px] rounded-sm border border-accent bg-bg p-0.5 text-center font-heading text-lg leading-none text-text tabular-nums";

type TrackerProps = {
  label: Catalog["combat"]["wounds"];
  value: number;
  threshold: number;
  onChange: (value: number) => void;
};

/** A thin bar to the threshold; past it, the bar turns to the text colour. */
function TrackerBar({
  value,
  threshold,
}: Pick<TrackerProps, "value" | "threshold">) {
  const pct = threshold > 0 ? Math.min(100, (value / threshold) * 100) : 100;
  return (
    <div
      aria-hidden="true"
      className="h-[3px] min-w-6 flex-1 overflow-hidden rounded-sm bg-neutral-200"
    >
      <div
        data-over={value > threshold ? "true" : "false"}
        style={{ width: `${pct}%` }}
        className={`h-full ${value > threshold ? "bg-text" : "bg-accent"}`}
      />
    </div>
  );
}

function EditableNumber(props: {
  name: string;
  value: number;
  threshold: number;
  onCommit: (raw: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <button
        type="button"
        aria-label={props.name}
        onClick={() => setDraft(String(props.value))}
        className={NUM_BTN}
      >
        {props.value}
        <span className="text-[13px] text-neutral-600">{` / ${props.threshold}`}</span>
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

/** Wounds / strain counter: − / +, a number that turns into a field on click, and a bar. */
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
    <div className="flex items-center gap-1.5">
      <span className="w-16 text-xs text-neutral-700">{label.name}</span>
      <button
        type="button"
        aria-label={label.decrease}
        disabled={value <= 0}
        onClick={() => set(value - 1)}
        className={STEP_BTN}
      >
        <Minus aria-hidden="true" size={12} strokeWidth={1.5} />
      </button>
      <EditableNumber
        name={label.name}
        value={value}
        threshold={threshold}
        onCommit={commitRaw}
      />
      <button
        type="button"
        aria-label={label.increase}
        disabled={value >= max}
        onClick={() => set(value + 1)}
        className={STEP_BTN}
      >
        <Plus aria-hidden="true" size={12} strokeWidth={1.5} />
      </button>
      <TrackerBar value={value} threshold={threshold} />
    </div>
  );
}
