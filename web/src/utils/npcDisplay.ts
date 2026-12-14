import { pickText, type FreeText, type Npc } from "@dm-display/shared";
import type { Language } from "./language";

/** The NPC's name in `language`, falling back to French. */
export const npcName = (npc: Pick<Npc, "name">, language: Language) =>
  pickText(npc.name, language);

/** `name` followed by its rank or rating, when it has one. */
export const withNumber = (name: string, n: number | undefined) =>
  n === undefined ? name : `${name} ${n}`;

/** A free text's plain string in `language`. */
export const textIn = (text: FreeText, language: Language) =>
  pickText(text, language).text;
