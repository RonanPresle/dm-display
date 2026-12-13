import { z } from "zod";
import { schemaKey } from "./schema-key.ts";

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
export const skillSchema = z.object({ name: text, rank: posInt.optional() });
export const namedDescriptionSchema = z.object({
  name: text,
  description: text,
});
export const weaponSchema = z.object({
  name: text,
  skill: text,
  damage: nonNeg,
  critical: posInt.optional(),
  range: text,
  qualities: z.array(text).default([]),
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
  name: text,
  type: adversaryTypeSchema,
  characteristics: characteristicsSchema,
  soak: nonNeg,
  woundThreshold: posInt,
  strainThreshold: posInt.optional(),
  defense: defenseSchema,
  skills: z.array(skillSchema).default([]),
  talents: z.array(namedDescriptionSchema).default([]),
  abilities: z.array(namedDescriptionSchema).default([]),
  weapons: z.array(weaponSchema).default([]),
  equipment: z.array(text).default([]),
  portrait: portraitPathSchema.optional(),
  notes: z.string().optional(),
});
/** An NPC file: an NPC, plus the `$schema` editors and agents read. */
export const npcFileSchema = npcSchema.extend(schemaKey);

export type AdversaryType = z.infer<typeof adversaryTypeSchema>;
export type NpcCharacteristics = z.infer<typeof characteristicsSchema>;
export type NpcDefense = z.infer<typeof defenseSchema>;
export type NpcSkill = z.infer<typeof skillSchema>;
export type NpcNamedDescription = z.infer<typeof namedDescriptionSchema>;
export type NpcWeapon = z.infer<typeof weaponSchema>;
export type Npc = z.infer<typeof npcSchema>;
