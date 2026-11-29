import { z } from "zod";

export const skillSchema = z.object({
  name: z.string(),
  rank: z.number().optional(),
});

export const namedDescriptionSchema = z.object({
  name: z.string(),
  description: z.string(),
});

export const npcSchema = z.looseObject({
  skills: z.array(skillSchema).default([]),
  talents: z.array(namedDescriptionSchema).default([]),
  abilities: z.array(namedDescriptionSchema).default([]),
  weapons: z.array(z.never()).default([]),
  equipment: z.array(z.string()).default([]),
});
