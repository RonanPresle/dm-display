import type { NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { portraitUrl } from "../utils/portraitUrl";

export type NpcPortraitProps = {
  npc: NpcRecord;
  /** The NPC's name in the chosen Language. */
  name: string;
  onPortraitClick?: (src: string) => void;
};

const PORTRAIT = "h-12 w-12 shrink-0 rounded-md border border-slate-700";
const ZOOM_BTN =
  "shrink-0 cursor-zoom-in rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";
const PLACEHOLDER = `${PORTRAIT} bg-slate-800 text-sm font-semibold text-slate-300`;

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/, 2)
    .reduce((acc, w) => acc + (w[0] ?? ""), "")
    .toUpperCase();

/** The portrait with its zoom button, or the initials when it is missing or fails. */
export function NpcPortrait({ npc, name, onPortraitClick }: NpcPortraitProps) {
  const { tx } = useCatalog();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = portraitUrl(npc);
  if (!src || failedSrc === src)
    return (
      <svg
        role="img"
        aria-label={tx.npcs.initials(name)}
        viewBox="0 0 48 48"
        className={PLACEHOLDER}
      >
        <text x="24" y="29" textAnchor="middle" fill="currentColor">
          {initials(name)}
        </text>
      </svg>
    );
  const img = (
    <img
      src={src}
      alt={tx.portrait.alt(name)}
      onError={() => setFailedSrc(src)}
      className={`${PORTRAIT} object-cover`}
    />
  );
  return onPortraitClick ? (
    <button
      type="button"
      data-zoom
      aria-label={tx.portrait.zoom(name)}
      onClick={() => onPortraitClick(src)}
      className={ZOOM_BTN}
    >
      {img}
    </button>
  ) : (
    img
  );
}
