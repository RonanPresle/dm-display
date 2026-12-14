import type { NpcRecord } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import type { NpcAddControl } from "../hooks/useNpcAddToCombat";
import { NpcAddForm } from "./NpcAddForm";
import { NpcPortrait } from "./NpcPortrait";
import { NpcSheet } from "./NpcSheet";
import { NpcStatsLine } from "./NpcStatsLine";

export type NpcSheetPanelProps = {
  /** The selected NPC; none shows the prompt. */
  npc: NpcRecord | undefined;
  ruleLookup?: RuleLookup;
  onPortraitClick?: (src: string) => void;
  /** The selected NPC's quantity and add; none hides the form. */
  addControl?: NpcAddControl;
  /** Shows a close button, for the narrow drawer. */
  onClose?: () => void;
};

const BADGE = "rounded border px-1.5 py-0.5 text-xs font-medium";
const TYPE_BADGE = `${BADGE} border-slate-700 bg-slate-800 text-slate-200`;
const WORLD = `${BADGE} border-amber-800/60 bg-amber-950/60 text-amber-200`;
const CLOSE =
  "ml-auto rounded px-2 text-lg text-slate-300 hover:text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";

/** The PNJ Page's right panel: the PNJ header over the shared NPC sheet. */
export function NpcSheetPanel({
  npc,
  ruleLookup = EMPTY_RULE_LOOKUP,
  onPortraitClick,
  addControl,
  onClose,
}: NpcSheetPanelProps) {
  const { tx, language } = useCatalog();
  const closeButton = onClose && (
    <button
      type="button"
      aria-label={tx.npcs.closeSheet}
      onClick={onClose}
      className={CLOSE}
    >
      {"×"}
    </button>
  );
  if (!npc)
    return (
      <div className="flex items-start gap-2">
        <p className="text-sm text-slate-400">{tx.npcs.selectPrompt}</p>
        {closeButton}
      </div>
    );
  const name = npcName(npc, language);
  return (
    <div className="@container space-y-3">
      <header className="flex items-start gap-3">
        <NpcPortrait
          npc={npc}
          name={name.text}
          size="sheet"
          onPortraitClick={onPortraitClick}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="flex flex-wrap items-center gap-2">
            <span lang={name.lang} className="text-base font-semibold">
              {name.text}
            </span>
            <span className={TYPE_BADGE}>{tx.adversaryTypes[npc.type]}</span>
            <span className={WORLD}>{npc.world}</span>
          </h3>
          <NpcStatsLine npc={npc} />
          {addControl && (
            <NpcAddForm name={name.text} control={addControl} variant="sheet" />
          )}
        </div>
        {closeButton}
      </header>
      <NpcSheet npc={npc} ruleLookup={ruleLookup} />
    </div>
  );
}
