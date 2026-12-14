import type { AdversaryType, NpcRecord } from "@dm-display/shared";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import { NpcPortrait } from "./NpcPortrait";
import { NpcStatsLine } from "./NpcStatsLine";

export type NpcCardProps = {
  npc: NpcRecord;
  showWorld?: boolean;
  /** The card whose sheet the panel shows. */
  selected?: boolean;
  onSelect?: (npc: NpcRecord) => void;
  onPortraitClick?: (src: string) => void;
  onAddToCombat?: (npc: NpcRecord, count: number) => void;
};

const CARD = "rounded-lg border bg-slate-900/80 text-slate-100";
const CARD_IDLE = "cursor-pointer border-slate-800";
const CARD_SELECTED = "cursor-pointer border-accent shadow-md";
const BTN =
  "flex w-full min-w-0 items-center justify-between gap-3 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const BADGE = "rounded border px-1.5 py-0.5 text-xs font-medium";
const TYPE_BADGE: Record<AdversaryType, string> = {
  minion: "border-slate-700 bg-slate-800 text-slate-200",
  rival: "border-sky-800/70 bg-sky-950/80 text-sky-300",
  nemesis: "border-rose-800/70 bg-rose-950/80 text-rose-300",
};
const WORLD = `${BADGE} border-amber-800/60 bg-amber-950/60 text-amber-200`;
const QTY_CLS =
  "w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 focus:border-amber-400 focus:outline-none";
const ADD_BTN =
  "rounded bg-amber-500 px-2.5 py-1 text-xs font-medium text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50";

export function NpcCard({
  npc,
  showWorld = false,
  selected = false,
  onSelect,
  onPortraitClick,
  onAddToCombat,
}: NpcCardProps) {
  const { tx, language } = useCatalog();
  const name = npcName(npc, language);
  const [qty, setQty] = useState("1");
  const [addedCount, setAddedCount] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );
  const parsedQty = /^\d+$/.test(qty.trim()) ? Number(qty) : Number.NaN;
  const validQty = Number.isSafeInteger(parsedQty) && parsedQty >= 1;
  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!validQty || !onAddToCombat) return;
    onAddToCombat(npc, parsedQty);
    setQty("1");
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    setAddedCount(parsedQty);
    timerRef.current = setTimeout(() => setAddedCount(null), 1500);
  };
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
      className={`${CARD} ${selected ? CARD_SELECTED : CARD_IDLE}`}
    >
      <div className="flex items-center gap-3 p-3">
        <NpcPortrait
          npc={npc}
          name={name.text}
          onPortraitClick={onPortraitClick}
        />
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-label={name.text}
            aria-pressed={selected}
            className={BTN}
          >
            <span className="min-w-0 flex-1 space-y-1">
              <span className="flex flex-wrap items-center gap-2">
                <span
                  lang={name.lang}
                  className="truncate text-base font-semibold"
                >
                  {name.text}
                </span>
                <span className={`${BADGE} ${TYPE_BADGE[npc.type]}`}>
                  {tx.adversaryTypes[npc.type]}
                </span>
                {showWorld && <span className={WORLD}>{npc.world}</span>}
              </span>
              <NpcStatsLine npc={npc} />
            </span>
          </button>
        </h3>
      </div>
      {onAddToCombat && (
        <form
          onSubmit={handleAdd}
          className="flex items-center gap-2 border-t border-slate-800/80 px-3 py-2"
        >
          <input
            type="number"
            min={1}
            step={1}
            aria-label={tx.npcs.quantityFor(name.text)}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className={QTY_CLS}
          />
          <button type="submit" disabled={!validQty} className={ADD_BTN}>
            {tx.npcs.addToCombat}
          </button>
          {addedCount !== null && (
            <output className="text-xs font-medium text-emerald-300">
              {tx.npcs.added(addedCount)}
            </output>
          )}
        </form>
      )}
    </article>
  );
}
