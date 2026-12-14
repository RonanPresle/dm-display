import type { AdversaryType, NpcRecord } from "@dm-display/shared";
import type { MouseEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import type { NpcAddControl } from "../hooks/useNpcAddToCombat";
import { NpcAddForm } from "./NpcAddForm";
import { NpcPortrait } from "./NpcPortrait";
import { NpcShortStats } from "./NpcStatsLine";

export type NpcCardProps = {
  npc: NpcRecord;
  showWorld?: boolean;
  /** The card whose sheet the panel shows. */
  selected?: boolean;
  onSelect?: (npc: NpcRecord) => void;
  onPortraitClick?: (src: string) => void;
  /** The NPC's quantity and add; none hides the form. */
  addControl?: NpcAddControl;
};

const CARD = "rounded-lg border bg-slate-900/80 text-slate-100";
const CARD_IDLE = "cursor-pointer border-slate-800";
const CARD_SELECTED = "cursor-pointer border-accent shadow-md";
const BTN =
  "flex w-full min-w-0 flex-col gap-1 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const BADGE = "rounded border px-1.5 py-0.5 text-xs font-medium";
const TYPE_BADGE: Record<AdversaryType, string> = {
  minion: "border-slate-700 bg-slate-800 text-slate-200",
  rival: "border-sky-800/70 bg-sky-950/80 text-sky-300",
  nemesis: "border-rose-800/70 bg-rose-950/80 text-rose-300",
};
const WORLD = `${BADGE} border-amber-800/60 bg-amber-950/60 text-amber-200`;

export function NpcCard({
  npc,
  showWorld = false,
  selected = false,
  onSelect,
  onPortraitClick,
  addControl,
}: NpcCardProps) {
  const { tx, language } = useCatalog();
  const name = npcName(npc, language);
  // A click anywhere selects, except the zoom button and the form.
  const handleSelect = (e: MouseEvent) => {
    const hit = e.target instanceof Element ? e.target : null;
    if (hit?.closest("[data-zoom], form")) return;
    onSelect?.(npc);
  };
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- the name button is the keyboard target
    <article
      onClick={handleSelect}
      className={`${CARD} space-y-2 p-2 ${selected ? CARD_SELECTED : CARD_IDLE}`}
    >
      <NpcPortrait
        npc={npc}
        name={name.text}
        size="card"
        onPortraitClick={onPortraitClick}
      />
      <h3 className="min-w-0 px-0.5">
        <button
          type="button"
          aria-label={name.text}
          aria-pressed={selected}
          className={BTN}
        >
          <span
            lang={name.lang}
            className="font-heading text-lg font-semibold leading-tight"
          >
            {name.text}
          </span>
          <span className="flex flex-wrap gap-1">
            <span className={`${BADGE} ${TYPE_BADGE[npc.type]}`}>
              {tx.adversaryTypes[npc.type]}
            </span>
            {showWorld && <span className={WORLD}>{npc.world}</span>}
          </span>
          <NpcShortStats npc={npc} />
        </button>
      </h3>
      {addControl && (
        <div className="border-t border-slate-800/80 pt-2">
          <NpcAddForm name={name.text} control={addControl} variant="card" />
        </div>
      )}
    </article>
  );
}
