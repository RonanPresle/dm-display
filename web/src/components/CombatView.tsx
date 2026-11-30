import type { NpcRecord } from "@dm-display/shared";
import type { Combatant } from "../utils/combatState";
import { CombatNpcPicker } from "./CombatNpcPicker";

export type CombatViewProps = {
  npcs: NpcRecord[];
  showWorld: boolean;
  combatants: Combatant[];
  onAdd: (npc: NpcRecord, count: number) => void;
};

const EMPTY_CLS =
  "rounded-lg border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400";

export function CombatView({
  npcs,
  showWorld,
  combatants,
  onAdd,
}: CombatViewProps) {
  return (
    <div className="space-y-4">
      <CombatNpcPicker npcs={npcs} showWorld={showWorld} onAdd={onAdd} />
      {combatants.length === 0 && (
        <p className={EMPTY_CLS}>
          No combatants in the fight yet. Choose an NPC above to start combat.
        </p>
      )}
    </div>
  );
}
