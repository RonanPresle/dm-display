import type { Combatant, CombatantColor } from "../utils/combatState";

export type CombatantCardProps = {
  combatant: Combatant;
  onWoundsChange: (wounds: number) => void;
  onStrainChange: (strain: number) => void;
  onColorChange: (color: CombatantColor | null) => void;
  onRemove: () => void;
};

const STEP_BTN =
  "h-7 w-7 rounded border border-slate-700 bg-slate-950 text-sm font-medium text-slate-100 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-40";

type StatTrackerProps = {
  label: string;
  value: number;
  threshold: number;
  onChange: (value: number) => void;
};

function StatTracker({ label, value, threshold, onChange }: StatTrackerProps) {
  return (
    <div className="flex items-center gap-2 text-xs text-slate-300">
      <span className="w-14 font-medium">{label}</span>
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= 0}
        onClick={() => onChange(Math.max(0, value - 1))}
        className={STEP_BTN}
      >
        -
      </button>
      <span className="w-12 text-center text-slate-100">{value}</span>
      <span className="text-slate-400">{`/ ${threshold}`}</span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(value + 1)}
        className={STEP_BTN}
      >
        +
      </button>
    </div>
  );
}

export function CombatantCard({
  combatant,
  onWoundsChange,
}: CombatantCardProps) {
  const title = `${combatant.name} #${combatant.instanceNumber}`;
  return (
    <article className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/80 p-3 text-slate-100">
      <h3 className="truncate text-base font-semibold">{title}</h3>
      <StatTracker
        label="Wounds"
        value={combatant.wounds}
        threshold={combatant.woundThreshold}
        onChange={onWoundsChange}
      />
    </article>
  );
}
