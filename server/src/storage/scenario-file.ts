import { WORLDS } from "./layout.ts";
import { resolveFile, type FileCode } from "./paths.ts";
import { readTextFile } from "./writer.ts";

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
  const segments = [WORLDS, world, "scenario.md"];
  const found = await resolveFile(dataDir, segments);
  if (!found.ok) return found;
  const file = await readTextFile(dataDir, segments.join("/"));
  return file
    ? { ok: true, markdown: file.value, etag: file.etag }
    : { ok: false, code: "notFound" };
}
