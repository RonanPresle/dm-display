import type { AdversaryType, NpcRecord } from "@dm-display/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { npcName } from "../utils/npcDisplay";
import type { RuleLookup } from "../utils/ruleLookup";
import { NpcStatDetails } from "./NpcStatDetails";
import { portraitUrl } from "../utils/portraitUrl";

export type NpcCardProps = {
  npc: NpcRecord;
  showWorld?: boolean;
  ruleLookup?: RuleLookup;
  onPortraitClick?: (src: string) => void;
  onAddToCombat?: (npc: NpcRecord, count: number) => void;
};

const CARD =
  "rounded-lg border border-slate-800 bg-slate-900/80 text-slate-100";
const BTN =
  "flex w-full min-w-0 items-center justify-between gap-3 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const BADGE = "rounded border px-1.5 py-0.5 text-xs font-medium";
const TYPE_BADGE: Record<AdversaryType, string> = {
  minion: "border-slate-700 bg-slate-800 text-slate-200",
  rival: "border-sky-800/70 bg-sky-950/80 text-sky-300",
  nemesis: "border-rose-800/70 bg-rose-950/80 text-rose-300",
};
const WORLD = `${BADGE} border-amber-800/60 bg-amber-950/60 text-amber-200`;
const PORTRAIT = "h-12 w-12 shrink-0 rounded-md border border-slate-700";
const ZOOM_BTN =
  "shrink-0 cursor-zoom-in rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const PLACEHOLDER = `${PORTRAIT} bg-slate-800 text-sm font-semibold text-slate-300`;
const CHEV = "shrink-0 text-xs text-slate-400";
const QTY_CLS =
  "w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 focus:border-amber-400 focus:outline-none";
const ADD_BTN =
  "rounded bg-amber-500 px-2.5 py-1 text-xs font-medium text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50";
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/, 2)
    .reduce((acc, w) => acc + (w[0] ?? ""), "")
    .toUpperCase();

export function NpcCard({
  npc,
  showWorld = false,
  ruleLookup,
  onPortraitClick,
  onAddToCombat,
}: NpcCardProps) {
  const { tx, language } = useCatalog();
  const name = npcName(npc, language);
  const [expanded, setExpanded] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [qty, setQty] = useState("1");
  const [addedCount, setAddedCount] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );
  const src = portraitUrl(npc);
  const { melee, ranged } = npc.defense;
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
  const img = src && (
    <img
      src={src}
      alt={tx.portrait.alt(name.text)}
      onError={() => setFailedSrc(src)}
      className={`${PORTRAIT} object-cover`}
    />
  );
  return (
    <article className={CARD}>
      <div className="flex items-center gap-3 p-3">
        {src && failedSrc !== src ? (
          onPortraitClick ? (
            <button
              type="button"
              aria-label={tx.portrait.zoom(name.text)}
              onClick={() => onPortraitClick(src)}
              className={ZOOM_BTN}
            >
              {img}
            </button>
          ) : (
            img
          )
        ) : (
          <svg
            role="img"
            aria-label={tx.npcs.initials(name.text)}
            viewBox="0 0 48 48"
            className={PLACEHOLDER}
          >
            <text x="24" y="29" textAnchor="middle" fill="currentColor">
              {initials(name.text)}
            </text>
          </svg>
        )}
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-label={name.text}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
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
              <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-300">
                <span>{tx.npcStats.soak(npc.soak)}</span>
                <span>{tx.npcStats.wounds(npc.woundThreshold)}</span>
                {npc.strainThreshold !== undefined && (
                  <span>{tx.npcStats.strain(npc.strainThreshold)}</span>
                )}
                <span>{tx.npcStats.defense(melee, ranged)}</span>
              </span>
            </span>
            <span aria-hidden="true" className={CHEV}>
              {expanded ? "▾" : "▸"}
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
      {expanded && (
        <div className="border-t border-slate-800 px-3 py-3">
          <NpcStatDetails npc={npc} ruleLookup={ruleLookup} />
        </div>
      )}
    </article>
  );
}
