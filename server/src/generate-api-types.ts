import { execFile } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { OPENAPI_FILE } from "./generate-openapi.ts";

/** The web client's types, generated from the contract and committed. */
export const API_TYPES_FILE = fileURLToPath(
  new URL("../../web/src/api/schema.d.ts", import.meta.url),
);

// Not a dependency: openapi-typescript needs TypeScript 5 (ADR 0006).
const GENERATOR = "openapi-typescript@7.13.0";

/** Writes the types of `openapi.json` to `outFile`. */
export async function generateApiTypes(outFile: string): Promise<void> {
  await promisify(execFile)("pnpm", [
    "dlx",
    GENERATOR,
    OPENAPI_FILE,
    "--output",
    outFile,
  ]);
}

const arg1 = process.argv[1];
if (arg1 && resolve(arg1) === fileURLToPath(import.meta.url))
  void generateApiTypes(API_TYPES_FILE).then(
    () => console.log(`Wrote ${API_TYPES_FILE}`),
    (err: unknown) => {
      console.error(err);
      process.exitCode = 1;
    },
  );
