import { type AdversaryType, type NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import {
  combatantTitle,
  standingMembers,
  type Combatant,
} from "../utils/combatState";
import type { RuleLookup } from "../utils/ruleLookup";
import { NpcSheet } from "./NpcSheet";
import { portraitUrl } from "../utils/portraitUrl";

export type CombatStatsPanelProps = {
  combatant: Combatant;
  npc?: NpcRecord;
  ruleLookup?: RuleLookup;
  onClose: () => void;
  /** Switches to the PNJ Page with this NPC selected. */
  onOpenInNpc?: (npcId: string) => void;
  onPortraitClick?: (src: string) => void;
};

const PANEL =
  "space-y-3 rounded-lg border border-slate-800 bg-slate-900/80 p-4 text-slate-100";
const BADGE = "rounded border px-1.5 py-0.5 text-xs font-medium";
const TYPE_BADGE: Record<AdversaryType, string> = {
  minion: "border-slate-700 bg-slate-800 text-slate-200",
  rival: "border-sky-800/70 bg-sky-950/80 text-sky-300",
  nemesis: "border-rose-800/70 bg-rose-950/80 text-rose-300",
};
const CLOSE =
  "shrink-0 rounded border border-slate-700 px-2 py-0.5 text-xs text-slate-300 hover:border-amber-400 hover:text-amber-200";
const PORTRAIT =
  "h-12 w-12 shrink-0 rounded-md border border-slate-700 object-cover";
const ZOOM =
  "shrink-0 cursor-zoom-in rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";

/** A Minion group's skill rank: standing minus one, hidden when none is left. */
function groupRank(combatant: Combatant): number | undefined {
  if (combatant.type !== "minion") return undefined;
  const rank = standingMembers(combatant) - 1;
  return rank > 0 ? rank : undefined;
}

export function CombatStatsPanel(props: CombatStatsPanelProps) {
  const { combatant, npc, ruleLookup, onClose, onOpenInNpc } = props;
  const { onPortraitClick } = props;
  const { tx, language } = useCatalog();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = npc ? portraitUrl(npc) : null;
  const img = npc && src && failedSrc !== src && (
    <img
      src={src}
      alt={tx.portrait.alt(npcName(npc, language).text)}
      onError={() => setFailedSrc(src)}
      className={PORTRAIT}
    />
  );
  const st = npc?.strainThreshold;
  return (
    <aside data-theme="dark" aria-label={tx.combat.sheet} className={PANEL}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {img && onPortraitClick && npc && src ? (
            <button
              type="button"
              aria-label={tx.portrait.zoom(npcName(npc, language).text)}
              onClick={() => onPortraitClick(src)}
              className={ZOOM}
            >
              {img}
            </button>
          ) : (
            img
          )}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold">
              {combatantTitle(combatant, language)}
            </h3>
            <span className={`${BADGE} ${TYPE_BADGE[combatant.type]}`}>
              {tx.adversaryTypes[combatant.type]}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {npc && onOpenInNpc && (
            <button
              type="button"
              onClick={() => onOpenInNpc(npc.id)}
              className={CLOSE}
            >
              {tx.combat.openInNpc}
            </button>
          )}
          <button
            type="button"
            aria-label={tx.combat.closeSheet}
            onClick={onClose}
            className={CLOSE}
          >
            {tx.combat.close}
          </button>
        </div>
      </div>
      {npc ? (
        <>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-300">
            <span>{tx.npcStats.soak(npc.soak)}</span>
            <span>{tx.npcStats.wounds(npc.woundThreshold)}</span>
            {st !== undefined && <span>{tx.npcStats.strain(st)}</span>}
            <span>
              {tx.npcStats.defense(npc.defense.melee, npc.defense.ranged)}
            </span>
          </div>
          <div className="border-t border-slate-800 pt-3">
            <NpcSheet
              npc={npc}
              ruleLookup={ruleLookup}
              groupRank={groupRank(combatant)}
            />
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-400">{tx.combat.npcMissing}</p>
      )}
    </aside>
  );
}
