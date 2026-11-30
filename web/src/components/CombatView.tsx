import type { NpcRecord } from "@dm-display/shared";
import type { Combatant, CombatantColor } from "../utils/combatState";
import { CombatNpcPicker } from "./CombatNpcPicker";
import { CombatantCard } from "./CombatantCard";

export type CombatViewProps = {
  npcs: NpcRecord[];
  showWorld: boolean;
  combatants: Combatant[];
  onAdd: (npc: NpcRecord, count: number) => void;
  onWoundsChange?: (id: string, wounds: number) => void;
  onStrainChange?: (id: string, strain: number) => void;
  onColorChange?: (id: string, color: CombatantColor | null) => void;
  onRemove?: (id: string) => void;
};

const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";

export function CombatView({
  npcs,
  showWorld,
  combatants,
  onAdd,
  onWoundsChange,
  onStrainChange,
  onColorChange,
  onRemove,
}: CombatViewProps) {
  return (
    <div className="space-y-4">
      <CombatNpcPicker npcs={npcs} showWorld={showWorld} onAdd={onAdd} />
      {combatants.length === 0 ? (
        <p className={EMPTY_CLS}>
          No combatants in the fight yet. Choose an NPC above to start combat.
        </p>
      ) : (
        <>
          <p className="text-sm text-slate-300">
            {`${combatants.length} ${combatants.length === 1 ? "combatant" : "combatants"}`}
          </p>
          <ul
            aria-label="Active combatants"
            className="grid gap-3 md:grid-cols-2"
          >
            {combatants.map((c) => (
              <li key={c.id}>
                <CombatantCard
                  combatant={c}
                  onWoundsChange={(w) => onWoundsChange?.(c.id, w)}
                  onStrainChange={(s) => onStrainChange?.(c.id, s)}
                  onColorChange={(color) => onColorChange?.(c.id, color)}
                  onRemove={() => onRemove?.(c.id)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
