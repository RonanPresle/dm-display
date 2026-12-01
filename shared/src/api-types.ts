import { z } from "zod";
import { npcSchema, type Npc } from "./npc-schema.ts";
import { sharedRulesSchema, type SharedRules } from "./rule-schema.ts";
import { talentSchema, type Talent } from "./talent-schema.ts";

const str = z.string();
export const apiDataResponseSchema = z.object({
  worlds: z.array(z.object({ name: str, hasScenario: z.boolean() })),
  npcs: z.array(npcSchema.extend({ id: str, world: str, filename: str })),
  rules: sharedRulesSchema,
  talents: z.array(talentSchema),
  warnings: z.array(z.object({ world: str, filename: str, message: str })),
});

export type NpcRecord = Npc & { id: string; world: string; filename: string };
export type WorldSummary = { name: string; hasScenario: boolean };
export type ValidationWarning = {
  world: string;
  filename: string;
  message: string;
};
export type ApiDataResponse = {
  worlds: WorldSummary[];
  npcs: NpcRecord[];
  rules: SharedRules;
  talents: Talent[];
  warnings: ValidationWarning[];
};
export type ApiErrorResponse = { error: string };
