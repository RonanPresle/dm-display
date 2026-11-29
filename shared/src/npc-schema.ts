import { z } from "zod";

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

export const npcSchema = z.looseObject({
  strainThreshold: z.number().optional(),
  skills: z.array(skillSchema).default([]),
  talents: z.array(namedDescriptionSchema).default([]),
  abilities: z.array(namedDescriptionSchema).default([]),
  weapons: z.array(weaponSchema).default([]),
  equipment: z.array(z.string()).default([]),
  portrait: z.string().optional(),
  notes: z.string().optional(),
});
