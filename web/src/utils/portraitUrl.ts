import type { NpcRecord } from "@dm-display/shared";
import { worldImageUrl } from "../api/client";

/** The URL of an NPC's portrait under its World's `images/`, or null. */
export function portraitUrl(npc: Pick<NpcRecord, "world" | "portrait">) {
  return npc.portrait ? worldImageUrl(npc.world, npc.portrait) : null;
}
