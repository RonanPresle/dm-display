import type { Combatant, CombatantColor } from "../utils/combatState";

export type CombatantCardProps = {
  combatant: Combatant;
  onWoundsChange: (wounds: number) => void;
  onStrainChange: (strain: number) => void;
  onColorChange: (color: CombatantColor | null) => void;
  onRemove: () => void;
};

export function CombatantCard({ combatant }: CombatantCardProps) {
  const title = `${combatant.name} #${combatant.instanceNumber}`;
  return (
    <article className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 text-slate-100">
      <h3 className="truncate text-base font-semibold">{title}</h3>
    </article>
  );
}
