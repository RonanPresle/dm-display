import type { NpcRecord } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import { standingMembers, type Combatant } from "../utils/combatState";
import type { RuleLookup } from "../utils/ruleLookup";
import { BADGE, TYPE_BADGE, WORLD } from "./npcBadges";
import { NpcPortrait } from "./NpcPortrait";
import { NpcSheet } from "./NpcSheet";
import { NpcStatsLine } from "./NpcStatsLine";
import { TOKEN_HEX } from "./tokenColors";

export type CombatStatsPanelProps = {
  combatant: Combatant;
  npc?: NpcRecord;
  ruleLookup?: RuleLookup;
  /** Switches to the PNJ Page with this NPC selected. */
  onOpenInNpc?: (npcId: string) => void;
  onPortraitClick?: (src: string) => void;
};

const KICKER =
  "flex items-center gap-1.5 text-[10px] tracking-widest text-accent-700 uppercase";
const OPEN =
  "self-start rounded-md px-1 py-0.5 font-heading text-[12.5px] font-(--font-heading-weight) text-accent hover:bg-accent/10";

/** A Minion group's skill rank: standing minus one, hidden when none is left. */
function groupRank(combatant: Combatant): number | undefined {
  if (combatant.type !== "minion") return undefined;
  const rank = standingMembers(combatant) - 1;
  return rank > 0 ? rank : undefined;
}

/** The Combat Page's sheet column: the selected Combatant's full NPC sheet (canvas). */
export function CombatStatsPanel(props: CombatStatsPanelProps) {
  const { combatant, npc, ruleLookup, onOpenInNpc, onPortraitClick } = props;
  const { tx, language } = useCatalog();
  if (!npc)
    return (
      <aside aria-label={tx.combat.sheet}>
        <p className="text-[13.5px] text-neutral-700 italic">
          {tx.combat.npcMissing}
        </p>
      </aside>
    );
  const name = npcName(npc, language);
  const hex = combatant.color && TOKEN_HEX[combatant.color];
  return (
    <aside aria-label={tx.combat.sheet} className="flex flex-col gap-3">
      <header className="flex items-start gap-3.5">
        <NpcPortrait
          npc={npc}
          name={name.text}
          size="sheet"
          onPortraitClick={onPortraitClick}
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className={KICKER}>
            {hex && (
              <span
                aria-hidden="true"
                style={{ background: hex }}
                className="size-[11px] rounded-full border border-[rgb(128_128_128/0.6)]"
              />
            )}
            {`${tx.combat.sheetColumn} · (${combatant.token})`}
          </p>
          <h3
            lang={name.lang}
            className="m-0 text-[26px] leading-[1.1] text-balance"
          >
            {name.text}
          </h3>
          <div className="flex flex-wrap gap-1">
            <span className={`${BADGE} ${TYPE_BADGE[combatant.type]}`}>
              {tx.adversaryTypes[combatant.type]}
            </span>
            <span className={WORLD}>{npc.world}</span>
          </div>
          <NpcStatsLine npc={npc} />
          {onOpenInNpc && (
            <button
              type="button"
              onClick={() => onOpenInNpc(npc.id)}
              className={OPEN}
            >
              {tx.combat.openInNpc}
              <span aria-hidden="true">{" →"}</span>
            </button>
          )}
        </div>
      </header>
      <NpcSheet
        npc={npc}
        ruleLookup={ruleLookup}
        groupRank={groupRank(combatant)}
      />
    </aside>
  );
}
