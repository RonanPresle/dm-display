import { z } from "zod";

/** A data file's optional `$schema` key: its JSON Schema, for editors and agents. */
export const schemaKey = { $schema: z.string().optional() };

/**
 * A `{ entries }` catalog file with each entry left unparsed, so that a bad
 * entry costs only itself. Each catalog's file schema extends it.
 */
export const catalogFileShellSchema = z.object({
  ...schemaKey,
  entries: z.array(z.unknown()),
});
