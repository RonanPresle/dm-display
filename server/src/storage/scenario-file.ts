import { WORLDS } from "./layout.ts";
import { resolveFile, type FileCode } from "./paths.ts";
import {
  normalized,
  readTextFile,
  writeTextFile,
  type StaleWrite,
} from "./writer.ts";

const segmentsOf = (world: string) => [WORLDS, world, "scenario.md"];

/**
 * A World's Scenario. `dataDir` is the real path `openDataDir` gave, `world`
 * a safe folder name.
 */
export async function readScenario(
  dataDir: string,
  world: string,
): Promise<
  { ok: true; markdown: string; etag: string } | { ok: false; code: FileCode }
> {
  const segments = segmentsOf(world);
  const found = await resolveFile(dataDir, segments);
  if (!found.ok) return found;
  const file = await readTextFile(dataDir, segments.join("/"));
  return file
    ? { ok: true, markdown: file.value, etag: file.etag }
    : { ok: false, code: "notFound" };
}

/**
 * Writes the Scenario of an existing World folder, if its ETag is `expected`
 * (`null`: there must be none yet). A link out of DATA_DIR is never followed.
 */
export async function writeScenario(
  dataDir: string,
  world: string,
  markdown: string,
  expected: string | null,
): Promise<
  | { ok: true; markdown: string; etag: string }
  | { ok: false; code: "forbidden" }
  | StaleWrite
> {
  const segments = segmentsOf(world);
  const found = await resolveFile(dataDir, segments);
  if (!found.ok && found.code === "forbidden")
    return { ok: false, code: "forbidden" };
  const path = segments.join("/");
  const written = await writeTextFile(dataDir, path, markdown, expected);
  return written.ok ? { ...written, markdown: normalized(markdown) } : written;
}
