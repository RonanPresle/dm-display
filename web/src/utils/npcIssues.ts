/** Names the fields of a refused NPC save as its editor does (story 51). */
import type { Catalog } from "../i18n/catalog";
import type { Refusal } from "./apiResponse";
import { npcBody, type NpcDraft } from "./npcDraft";

type Body = ReturnType<typeof npcBody>;

/** The label of each field, by its key in the NPC sent. */
function labels({ npcEditor: t, npcSheet }: Catalog) {
  return new Map<string, string>(
    Object.entries({
      ...npcSheet.characteristicNames,
      name: t.fieldName,
      type: t.type,
      portrait: t.portrait,
      characteristics: t.characteristics,
      soak: t.soak,
      woundThreshold: t.woundThreshold,
      strainThreshold: t.strainThreshold,
      melee: t.melee,
      ranged: t.ranged,
      skills: t.skills,
      skill: t.skill,
      rank: t.rank,
      talents: t.talents,
      note: t.fieldNote,
      abilities: npcSheet.abilities,
      description: t.fieldEffect,
      weapons: npcSheet.weapons,
      damage: t.damage,
      critical: t.critical,
      range: t.range,
      qualities: t.quality,
      rating: t.rating,
      equipment: npcSheet.equipment,
      notes: npcSheet.gmNotes,
    }),
  );
}

/**
 * The name typed for the `index`th ability or weapon sent: blank rows are not,
 * so its number alone could point at another row.
 */
function rowName(body: Body, list: string, index: number) {
  const rows =
    list === "abilities"
      ? body.abilities
      : list === "weapons"
        ? body.weapons
        : [];
  const name = rows[index]?.name;
  return name?.fr.trim() || name?.en.trim();
}

/** `weapons.0.skill` as "Weapons (Blade) › Skill". */
function fieldLabel(tx: Catalog, field: string, body: Body) {
  const names = labels(tx);
  const keys = field.split(".");
  // These only group fields that name themselves.
  const shown = ["characteristics", "defense"].includes(keys[0] ?? "")
    ? keys.slice(1)
    : keys;
  const parts: string[] = [];
  shown.forEach((key, i) => {
    const index = Number(key);
    if (!Number.isInteger(index)) {
      // A quality is named by its number: its id says nothing more.
      if (key !== "id") parts.push(names.get(key) ?? key);
      return;
    }
    const name = i === 1 ? rowName(body, shown[0] ?? "", index) : undefined;
    const row = name ? `(${name})` : `${index + 1}`;
    parts.push(`${parts.pop()} ${row}`);
  });
  return parts.join(" › ");
}

/** `refusal` with each issue's field named in the GM's Language. */
export function labelledRefusal(
  tx: Catalog,
  refusal: Refusal | null,
  draft: NpcDraft,
): Refusal | null {
  if (!refusal) return null;
  const body = npcBody(draft);
  const issues = refusal.issues.map((issue) => {
    const { field } = issue.params;
    if (typeof field !== "string") return issue;
    const params = { ...issue.params, field: fieldLabel(tx, field, body) };
    return { ...issue, params };
  });
  return { ...refusal, issues };
}
