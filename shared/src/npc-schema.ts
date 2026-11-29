import { z } from "zod";

export const adversaryTypeSchema = z.enum(["minion", "rival", "nemesis"]);

export const characteristicsSchema = z.object({
  brawn: z.number(),
  agility: z.number(),
  intellect: z.number(),
  cunning: z.number(),
  willpower: z.number(),
  presence: z.number(),
});

export const defenseSchema = z.object({
  melee: z.number(),
  ranged: z.number(),
});

export const skillSchema = z.object({
  name: z.string(),
  rank: z.number().optional(),
});

export const namedDescriptionSchema = z.object({
  name: z.string(),
  description: z.string(),
});

export const weaponSchema = z.object({
  name: z.string(),
  skill: z.string(),
  damage: z.number(),
  critical: z.number().optional(),
  range: z.string(),
  qualities: z.array(z.string()).default([]),
});

export const npcSchema = z.object({
  name: z.string(),
  type: adversaryTypeSchema,
  characteristics: characteristicsSchema,
  soak: z.number(),
  woundThreshold: z.number(),
  strainThreshold: z.number().optional(),
  defense: defenseSchema,
  skills: z.array(skillSchema).default([]),
  talents: z.array(namedDescriptionSchema).default([]),
  abilities: z.array(namedDescriptionSchema).default([]),
  weapons: z.array(weaponSchema).default([]),
  equipment: z.array(z.string()).default([]),
  portrait: z.string().optional(),
  notes: z.string().optional(),
});
