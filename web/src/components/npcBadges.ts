import type { AdversaryType } from "@dm-display/shared";

/** The base look of an NPC badge, shared by the card and the sheet header. */
export const BADGE = "rounded border px-1.5 py-0.5 text-xs font-medium";
export const TYPE_BADGE: Record<AdversaryType, string> = {
  minion: "border-slate-700 bg-slate-800 text-slate-200",
  rival: "border-sky-800/70 bg-sky-950/80 text-sky-300",
  nemesis: "border-rose-800/70 bg-rose-950/80 text-rose-300",
};
export const WORLD = `${BADGE} border-amber-800/60 bg-amber-950/60 text-amber-200`;
