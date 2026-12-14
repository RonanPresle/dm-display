import { z } from "zod";

/** A data file's optional `$schema` key: its JSON Schema, for editors and agents. */
export const schemaKey = { $schema: z.string().optional() };
