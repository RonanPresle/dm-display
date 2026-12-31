/** Writing the image files of a scope (ADR 0004, 0007). */
import { mkdir, realpath } from "node:fs/promises";
import { join, sep } from "node:path";
import { scopeDir, type Scope } from "./layout.ts";
import { createFile } from "./writer.ts";

/** Whether `dir` is still under `root` once its symlinks are followed. */
const inside = async (root: string, dir: string) =>
  (await realpath(dir)).startsWith(`${root}${sep}`);

/**
 * Writes `bytes` to a new `<scope>/images/<folder>/<stem><ext>`, suffixed on a
 * clash, and gives its name. `dataDir` is the real path `openDataDir` gave,
 * `folder` a safe segment.
 */
export async function createImageFile(
  dataDir: string,
  scope: Scope,
  folder: string,
  { stem, ext, bytes }: { stem: string; ext: string; bytes: Uint8Array },
): Promise<{ ok: true; name: string } | { ok: false; code: "forbidden" }> {
  const dir = join(dataDir, scopeDir(scope), "images", folder);
  await mkdir(dir, { recursive: true });
  if (!(await inside(dataDir, dir))) return { ok: false, code: "forbidden" };
  return { ok: true, name: await createFile(dir, stem, ext, bytes) };
}
