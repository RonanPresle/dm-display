import { z } from "zod";

export const npcSchema = z.looseObject({
  skills: z.array(z.never()).default([]),
  talents: z.array(z.never()).default([]),
  abilities: z.array(z.never()).default([]),
  weapons: z.array(z.never()).default([]),
  equipment: z.array(z.never()).default([]),
});
