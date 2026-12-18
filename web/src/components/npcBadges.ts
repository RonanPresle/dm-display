import type { AdversaryType } from "@dm-display/shared";

/** The canvas `.tag` look of an NPC badge, shared by the cards and the sheets. */
export const BADGE =
  "inline-flex shrink-0 items-center rounded-[calc(var(--radius-md)*0.75)] px-[7px] py-px text-[11px] tracking-[0.02em]";
/** Canvas tag per type: Sbire neutral, Rival outline, Némésis accent. */
export const TYPE_BADGE: Record<AdversaryType, string> = {
  minion: "bg-neutral-100 text-neutral-800",
  rival: "border border-accent text-accent",
  nemesis: "bg-accent-100 text-accent-800",
};
export const WORLD = `${BADGE} bg-neutral-100 text-neutral-800`;
