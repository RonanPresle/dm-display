import type { NpcRecord } from "@dm-display/shared";
import { Copy, Pencil } from "lucide-react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import { EMPTY_RULE_LOOKUP, type RuleLookup } from "../utils/ruleLookup";
import type { NpcAddControl } from "../hooks/useNpcAddToCombat";
import { NpcAddForm } from "./NpcAddForm";
import { BADGE, TYPE_BADGE, WORLD } from "./npcBadges";
import { NpcPortrait } from "./NpcPortrait";
import { NpcSheet } from "./NpcSheet";
import { NpcStatsLine } from "./NpcStatsLine";
import { Button } from "./ui/Button";

export type NpcSheetPanelProps = {
  /** The selected NPC; none shows the prompt. */
  npc: NpcRecord | undefined;
  ruleLookup?: RuleLookup;
  onPortraitClick?: (src: string) => void;
  /** The selected NPC's quantity and add; none hides the form. */
  addControl?: NpcAddControl;
  onEdit: (npc: NpcRecord) => void;
  onDuplicate: (npc: NpcRecord) => void;
};

/** The PNJ Page's right panel: the PNJ header over the shared NPC sheet. */
export function NpcSheetPanel({
  npc,
  ruleLookup = EMPTY_RULE_LOOKUP,
  onPortraitClick,
  addControl,
  onEdit,
  onDuplicate,
}: NpcSheetPanelProps) {
  const { tx, language } = useCatalog();
  if (!npc)
    return <p className="text-sm text-neutral-700">{tx.npcs.selectPrompt}</p>;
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
            <span className={`${BADGE} ${TYPE_BADGE[npc.type]}`}>
              {tx.adversaryTypes[npc.type]}
            </span>
            <span className={WORLD}>{npc.world}</span>
          </h3>
          <NpcStatsLine npc={npc} />
          {addControl && (
            <NpcAddForm name={name.text} control={addControl} variant="sheet" />
          )}
          <div className="flex gap-1.5">
            <Button
              variant="icon"
              icon={Pencil}
              aria-label={tx.npcEditor.edit}
              title={tx.npcEditor.edit}
              onClick={() => onEdit(npc)}
              className="size-7"
            />
            <Button
              variant="icon"
              icon={Copy}
              aria-label={tx.npcEditor.duplicate}
              title={tx.npcEditor.duplicate}
              onClick={() => onDuplicate(npc)}
              className="size-7"
            />
          </div>
        </div>
      </header>
      <NpcSheet npc={npc} ruleLookup={ruleLookup} />
    </div>
  );
}
