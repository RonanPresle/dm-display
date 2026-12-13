import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dataFileSchemas } from "@dm-display/shared";

/** `schemas/` at the repo root: the committed JSON Schemas of data files. */
export const SCHEMAS_DIR = fileURLToPath(
  new URL("../../schemas", import.meta.url),
);

/** Rewrites `schemas/` from the zod schemas; returns the file names. */
export async function generateSchemas(): Promise<string[]> {
  const dir = SCHEMAS_DIR;
  const files = dataFileSchemas();
  await mkdir(dir, { recursive: true });
  const keep = new Set(files.map((f) => f.name));
  for (const old of await readdir(dir))
    if (!keep.has(old)) await rm(join(dir, old));
  for (const { name, text } of files) await writeFile(join(dir, name), text);
  return [...keep];
}

const arg1 = process.argv[1];
if (arg1 && resolve(arg1) === fileURLToPath(import.meta.url))
  void generateSchemas().then(
    (names) => console.log(`Wrote ${names.join(", ")} to ${SCHEMAS_DIR}`),
    (err: unknown) => {
      console.error(err);
      process.exitCode = 1;
    },
  );
