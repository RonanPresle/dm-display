import { Fragment } from "react";
import type { NpcRecord } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";

/** The soak, thresholds and defense line, shared by the card and the sheet header. */
export function NpcStatsLine({ npc }: { npc: NpcRecord }) {
  const { tx } = useCatalog();
  const { melee, ranged } = npc.defense;
  const stats = [
    tx.npcStats.soak(npc.soak),
    tx.npcStats.wounds(npc.woundThreshold),
    npc.strainThreshold === undefined
      ? null
      : tx.npcStats.strain(npc.strainThreshold),
    tx.npcStats.defense(melee, ranged),
  ].filter((s) => s !== null);
  return (
    <span className="flex flex-wrap gap-x-1 text-xs text-neutral-700 tabular-nums">
      {stats.map((stat, i) => (
        <Fragment key={stat}>
          {i > 0 && <span aria-hidden="true">{"·"}</span>}
          <span>{stat}</span>
        </Fragment>
      ))}
    </span>
  );
}

/** The card's one-line stats: `Enc. · Bl. · Str. · Déf.`. */
export function NpcShortStats({ npc }: { npc: NpcRecord }) {
  const { tx } = useCatalog();
  const { melee, ranged } = npc.defense;
  return (
    <span className="text-xs text-neutral-700 tabular-nums">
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
