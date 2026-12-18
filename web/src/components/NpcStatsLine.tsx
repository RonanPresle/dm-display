import type { NpcRecord } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";

/** The soak, thresholds and defense line, shared by the card and the sheet header. */
export function NpcStatsLine({ npc }: { npc: NpcRecord }) {
  const { tx } = useCatalog();
  const { melee, ranged } = npc.defense;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-neutral-800 dark:text-slate-300">
      <span>{tx.npcStats.soak(npc.soak)}</span>
      <span>{tx.npcStats.wounds(npc.woundThreshold)}</span>
      {npc.strainThreshold !== undefined && (
        <span>{tx.npcStats.strain(npc.strainThreshold)}</span>
      )}
      <span>{tx.npcStats.defense(melee, ranged)}</span>
    </span>
  );
}

/** The card's one-line stats: `Enc. · Bl. · Str. · Déf.`. */
export function NpcShortStats({ npc }: { npc: NpcRecord }) {
  const { tx } = useCatalog();
  const { melee, ranged } = npc.defense;
  return (
    <span className="text-xs text-neutral-800 dark:text-slate-300 tabular-nums">
      {tx.npcStats.short(
        npc.soak,
        npc.woundThreshold,
        npc.strainThreshold,
        melee,
        ranged,
      )}
    </span>
  );
}
