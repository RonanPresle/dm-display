import type { NpcRecord } from "@dm-display/shared";

const enc = encodeURIComponent;

/** The URL of an NPC's portrait under its World's `images/`, or null. */
export function portraitUrl(npc: Pick<NpcRecord, "world" | "portrait">) {
  if (!npc.portrait) return null;
  const path = npc.portrait.split("/").map(enc).join("/");
  return `/api/worlds/${enc(npc.world)}/images/${path}`;
}
