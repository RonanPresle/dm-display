import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openApiText } from "@dm-display/shared/openapi";

/** `openapi.json` at the repo root: the committed API contract. */
export const OPENAPI_FILE = fileURLToPath(
  new URL("../../openapi.json", import.meta.url),
);

const arg1 = process.argv[1];
if (arg1 && resolve(arg1) === fileURLToPath(import.meta.url))
  void writeFile(OPENAPI_FILE, openApiText()).then(
    () => console.log(`Wrote ${OPENAPI_FILE}`),
    (err: unknown) => {
      console.error(err);
      process.exitCode = 1;
    },
  );
