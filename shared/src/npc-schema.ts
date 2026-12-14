import { z } from "zod";
import { freeTextSchema } from "./free-text.ts";
import { ruleIdSchema } from "./rule-schema.ts";
import { schemaKey } from "./schema-key.ts";
import { talentIdSchema } from "./talent-schema.ts";

const text = z.string().trim().min(1);
const stat = z.number().int().min(1).max(6);
const nonNeg = z.number().int().min(0);
const posInt = z.number().int().min(1);

export const adversaryTypeSchema = z.enum(["minion", "rival", "nemesis"]);
export const characteristicsSchema = z.object({
  brawn: stat,
  agility: stat,
  intellect: stat,
  cunning: stat,
  willpower: stat,
  presence: stat,
});
export const defenseSchema = z.object({ melee: nonNeg, ranged: nonNeg });
/** A Skill of the NPC, by id; no rank means a minion group skill. */
export const skillSchema = z.object({
  id: ruleIdSchema,
  rank: posInt.optional(),
});
/** The ranges of the rules, labelled by the interface catalog. */
export const rangeSchema = z.enum([
  "engaged",
  "short",
  "medium",
  "long",
  "extreme",
]);
/** A talent of the talent list, by id, with the NPC's own note. */
export const npcTalentSchema = z.object({
  id: talentIdSchema,
  rank: posInt.optional(),
  note: freeTextSchema.optional(),
});
export const namedDescriptionSchema = z.object({
  name: freeTextSchema,
  description: freeTextSchema,
});
/** A weapon quality of the qualities Rules; the rating is not checked. */
export const weaponQualitySchema = z.object({
  id: ruleIdSchema,
  rating: posInt.optional(),
});
export const weaponSchema = z.object({
  name: freeTextSchema,
  skill: ruleIdSchema,
  damage: nonNeg,
  critical: posInt.optional(),
  range: rangeSchema,
  qualities: z.array(weaponQualitySchema).default([]),
});
/** A segment of a path under `images/`: no `..`, no hidden or empty name. */
const isSafeSegment = (s: string) =>
  s !== "" && !/[\\\0]/.test(s) && !s.startsWith(".") && !s.includes("..");
/** `portrait` is a path relative to its World's `images/`, e.g. `pnj/a.png`. */
export const portraitPathSchema = text.refine(
  (v) => v.split("/").every(isSafeSegment),
  {
    message: "Portrait must be a safe path inside images/",
    params: { code: "unsafePortrait" },
  },
);

export const npcSchema = z.object({
  name: freeTextSchema,
  type: adversaryTypeSchema,
  characteristics: characteristicsSchema,
  soak: nonNeg,
  woundThreshold: posInt,
  strainThreshold: posInt.optional(),
  defense: defenseSchema,
  skills: z.array(skillSchema).default([]),
  talents: z.array(npcTalentSchema).default([]),
  abilities: z.array(namedDescriptionSchema).default([]),
  weapons: z.array(weaponSchema).default([]),
  equipment: z.array(freeTextSchema).default([]),
  portrait: portraitPathSchema.optional(),
  notes: freeTextSchema.optional(),
});
/** An NPC file: an NPC, plus the `$schema` editors and agents read. */
export const npcFileSchema = npcSchema.extend(schemaKey);

export type AdversaryType = z.infer<typeof adversaryTypeSchema>;
export type NpcCharacteristics = z.infer<typeof characteristicsSchema>;
export type NpcDefense = z.infer<typeof defenseSchema>;
export type NpcSkill = z.infer<typeof skillSchema>;
export type NpcRange = z.infer<typeof rangeSchema>;
export type NpcTalent = z.infer<typeof npcTalentSchema>;
export type NpcWeaponQuality = z.infer<typeof weaponQualitySchema>;
export type NpcNamedDescription = z.infer<typeof namedDescriptionSchema>;
export type NpcWeapon = z.infer<typeof weaponSchema>;
export type Npc = z.infer<typeof npcSchema>;
