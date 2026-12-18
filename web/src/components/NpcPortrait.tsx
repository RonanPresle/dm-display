import type { NpcRecord } from "@dm-display/shared";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { portraitUrl } from "../utils/portraitUrl";

export type NpcPortraitProps = {
  npc: NpcRecord;
  /** The NPC's name in the chosen Language. */
  name: string;
  /** The card's full-width frame, the sheet header's fixed one, or the narrower one of a Scenario reference. */
  size: "card" | "sheet" | "reference";
  onPortraitClick?: (src: string) => void;
};

const FRAME =
  "relative aspect-[4/5] shrink-0 overflow-hidden rounded-md border border-divider bg-surface dark:border-slate-700 dark:bg-slate-800";
const FRAME_SIZE = {
  card: "w-full",
  sheet: "w-28",
  reference: "w-[84px]",
} as const;
const ZOOM_BTN =
  "absolute right-2 top-2 grid h-7 w-7 cursor-zoom-in place-items-center rounded border border-slate-600 bg-slate-950/80 text-slate-100 hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/, 2)
    .reduce((acc, w) => acc + (w[0] ?? ""), "")
    .toUpperCase();

/** The 4:5 portrait with its zoom button, or the initials when it is missing or fails. */
export function NpcPortrait({
  npc,
  name,
  size,
  onPortraitClick,
}: NpcPortraitProps) {
  const { tx } = useCatalog();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = portraitUrl(npc);
  const frame = `${FRAME} ${FRAME_SIZE[size]}`;
  if (!src || failedSrc === src)
    return (
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- text initials, there is no image to point an img at
        role="img"
        aria-label={tx.npcs.initials(name)}
        className={`${frame} grid place-items-center font-heading text-4xl font-semibold tracking-wider text-neutral-700 dark:text-slate-300`}
      >
        {initials(name)}
      </div>
    );
  return (
    <div className={frame}>
      <img
        src={src}
        alt={tx.portrait.alt(name)}
        onError={() => setFailedSrc(src)}
        className="h-full w-full object-cover"
      />
      {onPortraitClick && (
        <button
          type="button"
          aria-label={tx.portrait.zoom(name)}
          onClick={(e) => {
            e.stopPropagation(); // a zoom does not select the card
            onPortraitClick(src);
          }}
          className={ZOOM_BTN}
        >
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            aria-hidden="true"
            className="fill-none stroke-current stroke-[1.5]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 3h6v6" />
            <path d="M9 21H3v-6" />
            <path d="M21 3l-7 7" />
            <path d="M3 21l7-7" />
          </svg>
        </button>
      )}
    </div>
  );
}
