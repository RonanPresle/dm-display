import type { AdversaryType, NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import { NpcStatDetails } from "./NpcStatDetails";

export type NpcCardProps = {
  npc: NpcRecord;
  showWorld?: boolean;
  onPortraitClick?: (src: string) => void;
};

const CARD =
  "rounded-lg border border-slate-800 bg-slate-900/80 text-slate-100";
const BTN =
  "flex w-full min-w-0 items-center justify-between gap-3 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const BADGE = "rounded border px-1.5 py-0.5 text-xs font-medium";
const TYPE_BADGE: Record<AdversaryType, readonly [string, string]> = {
  minion: ["Minion", "border-slate-700 bg-slate-800 text-slate-200"],
  rival: ["Rival", "border-sky-800/70 bg-sky-950/80 text-sky-300"],
  nemesis: ["Nemesis", "border-rose-800/70 bg-rose-950/80 text-rose-300"],
};
const WORLD = `${BADGE} border-amber-800/60 bg-amber-950/60 text-amber-200`;
const PORTRAIT = "h-12 w-12 shrink-0 rounded-md border border-slate-700";
const ZOOM_BTN =
  "shrink-0 cursor-zoom-in rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const PLACEHOLDER = `${PORTRAIT} bg-slate-800 text-sm font-semibold text-slate-300`;
const CHEV = "shrink-0 text-xs text-slate-400";
const enc = encodeURIComponent;
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/, 2)
    .reduce((acc, w) => acc + (w[0] ?? ""), "")
    .toUpperCase();

export function NpcCard({
  npc,
  showWorld = false,
  onPortraitClick,
}: NpcCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [typeLabel, typeCls] = TYPE_BADGE[npc.type];
  const src = npc.portrait
    ? `/api/worlds/${enc(npc.world)}/assets/${enc(npc.portrait)}`
    : null;
  const { melee, ranged } = npc.defense;
  const img = src && (
    <img
      src={src}
      alt={`${npc.name} portrait`}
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
              aria-label={`Zoom portrait of ${npc.name}`}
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
            aria-label={`${npc.name} portrait placeholder`}
            viewBox="0 0 48 48"
            className={PLACEHOLDER}
          >
            <text x="24" y="29" textAnchor="middle" fill="currentColor">
              {initials(npc.name)}
            </text>
          </svg>
        )}
        <h3 className="min-w-0 flex-1">
          <button
            type="button"
            aria-label={npc.name}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className={BTN}
          >
            <span className="min-w-0 flex-1 space-y-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate text-base font-semibold">
                  {npc.name}
                </span>
                <span className={`${BADGE} ${typeCls}`}>{typeLabel}</span>
                {showWorld && <span className={WORLD}>{npc.world}</span>}
              </span>
              <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-300">
                <span>Soak {npc.soak}</span>
                <span>Wounds {npc.woundThreshold}</span>
                {npc.strainThreshold !== undefined && (
                  <span>Strain {npc.strainThreshold}</span>
                )}
                <span>{`Defense ${melee}/${ranged}`}</span>
              </span>
            </span>
            <span aria-hidden="true" className={CHEV}>
              {expanded ? "▾" : "▸"}
            </span>
          </button>
        </h3>
      </div>
      {expanded && (
        <div className="border-t border-slate-800 px-3 py-3">
          <NpcStatDetails npc={npc} />
        </div>
      )}
    </article>
  );
}
