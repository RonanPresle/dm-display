import { z } from "zod";
import { criticalInjuryTableSchema } from "./critical-injury-schema.ts";
import { illustrationFileSchema } from "./illustration-schema.ts";
import { musicFileSchema } from "./music-schema.ts";
import { npcFileSchema } from "./npc-schema.ts";
import { ruleFileSchema } from "./rule-schema.ts";
import { skillFileSchema } from "./skill-schema.ts";
import { talentFileSchema } from "./talent-schema.ts";

/**
 * The data files' shapes, as authors write them, by JSON Schema file name.
 */
const DATA_FILES: Record<string, z.ZodType> = {
  "npc.schema.json": npcFileSchema,
  "rules.schema.json": ruleFileSchema,
  "critical-injuries.schema.json": criticalInjuryTableSchema,
  "talents.schema.json": talentFileSchema,
  "music.schema.json": musicFileSchema,
  "skills.schema.json": skillFileSchema,
  "illustrations.schema.json": illustrationFileSchema,
};

/**
 * The JSON Schema files `pnpm generate:schemas` writes to `schemas/`. Input
 * mode: defaults stay optional and transforms show what is written. Business
 * checks (unique ids, ranges, safe paths) are left to `validate:*`.
 */
export const dataFileSchemas = (): { name: string; text: string }[] =>
  Object.entries(DATA_FILES).map(([name, schema]) => {
    const json = z.toJSONSchema(schema, {
      io: "input",
      target: "draft-2020-12",
    });
    return { name, text: `${JSON.stringify(json, null, 2)}\n` };
  });
