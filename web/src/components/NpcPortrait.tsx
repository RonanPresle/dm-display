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

/* Canvas frame: a 4px surface mat with a divider outline. */
const FRAME =
  "relative aspect-[4/5] shrink-0 overflow-hidden bg-surface outline-1 outline-divider";
const FRAME_SIZE = {
  card: "w-full",
  sheet: "w-24",
  reference: "w-[84px]",
} as const;
const INITIALS_SIZE = {
  card: "text-5xl",
  sheet: "text-[32px]",
  reference: "text-[28px]",
} as const;
/* The whole picture is the zoom button (canvas). */
const ZOOM_BTN =
  "absolute inset-0 cursor-zoom-in border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/, 2)
    .reduce((acc, w) => acc + (w[0] ?? ""), "")
    .toUpperCase();

/** The 4:5 portrait, which zooms on click, or the initials when it is missing or fails. */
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
        className={`${frame} grid place-items-center font-heading ${INITIALS_SIZE[size]} font-semibold tracking-[0.04em] text-neutral-700`}
      >
        {initials(name)}
      </div>
    );
  return (
    <div className={frame}>
      <img
        src={src}
        alt={tx.portrait.alt(name)}
        decoding="async"
        // Only the card grid is long enough to defer; a sheet or zoom is on screen.
        loading={size === "card" ? "lazy" : "eager"}
        onError={() => setFailedSrc(src)}
        className="h-full w-full border-4 border-surface object-cover [filter:sepia(.22)_saturate(.82)_contrast(1.05)]"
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
        />
      )}
    </div>
  );
}
