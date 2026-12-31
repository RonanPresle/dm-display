/** The Reference picker's entries an editor builds from the loaded Rules. */
import {
  englishText,
  frenchText,
  npcStem,
  pickText,
  renderRuleMarkupPlainText,
  type FreeText,
  type NpcRecord,
} from "@dm-display/shared";
import type { Catalog } from "../i18n/catalog";
import type { Illustration } from "./illustrationScope";
import type { Language } from "./language";
import type { PickerReference, ReferenceType } from "./referencePicker";
import type { RuleSources } from "./ruleLookup";

type Citable = { id: string; name: FreeText; description?: FreeText };

/** Markdown marks, not the `_` inside an id. */
const MARKS = /\*\*|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu;

const otherName = (name: FreeText, lang: Language) => {
  const other = lang === "fr" ? englishText(name) : frenchText(name);
  return other === pickText(name, lang).text ? "" : (other ?? "");
};

/**
 * The states, qualities, Skills and talents of `sources`, their texts for a
 * field in `lang`.
 */
export function ruleReferences(
  sources: RuleSources,
  lang: Language,
): PickerReference[] {
  const lists: [ReferenceType, readonly Citable[]][] = [
    ["states", sources.states],
    ["qualities", sources.qualities],
    ["skills", sources.skills],
    ["talents", sources.talents],
  ];
  const names = new Map(
    lists.flatMap(([type, entries]) =>
      entries.map((e) => [`${type}:${e.id}`, pickText(e.name, lang).text]),
    ),
  );
  const plain = (text: FreeText) =>
    renderRuleMarkupPlainText(pickText(text, lang).text, (type, id) =>
      names.get(`${type}:${id}`),
    ).replace(MARKS, "");
  return lists.flatMap(([type, entries]) =>
    entries.map(({ id, name, description }) => ({
      type,
      id,
      name: pickText(name, lang).text,
      otherName: otherName(name, lang),
      description: description === undefined ? "" : plain(description),
    })),
  );
}

/**
 * What the Scenario of `world` cites beside the Rules: its NPCs, and the
 * Illustrations of it and of Common. Those of other Worlds resolve too, so
 * they are there without being offered.
 */
export function worldReferences(
  npcs: readonly NpcRecord[],
  illustrations: readonly Illustration[],
  world: string,
  lang: Language,
  tx: Catalog,
): PickerReference[] {
  const names = (name: FreeText) => ({
    name: pickText(name, lang).text,
    otherName: otherName(name, lang),
  });
  const described = (npc: NpcRecord) =>
    [
      tx.adversaryTypes[npc.type],
      tx.npcStats.short(
        npc.soak,
        npc.woundThreshold,
        npc.strainThreshold,
        npc.defense.melee,
        npc.defense.ranged,
      ),
    ].join(" · ");
  const category = ({ category: c, world: w }: Illustration) =>
    [
      tx.illustrations.category[c],
      ...(w === null ? [tx.illustrations.commonScope] : []),
    ].join(" · ");
  return [
    ...npcs
      .filter((npc) => npc.world === world)
      .map((npc): PickerReference => ({
        type: "npcs",
        id: npcStem(npc),
        ...names(npc.name),
        description: described(npc),
      })),
    ...illustrations.map((art): PickerReference => ({
      type: "illustrations",
      id: art.id,
      ...names(art.title),
      description: category(art),
      unlisted: art.world !== null && art.world !== world,
    })),
  ];
}
