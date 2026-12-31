/** Writing the image files of a scope (ADR 0004, 0007). */
import { mkdir, realpath } from "node:fs/promises";
import { join, sep } from "node:path";
import { errCode } from "./errors.ts";
import { scopeDir, type Scope } from "./layout.ts";
import { createFile } from "./writer.ts";

/**
 * Creates the folders of `segments` under `root` one level at a time, following
 * symlinks, and gives the real path of the last. Gives `null`, having created
 * nothing outside `root`, as soon as one of them leaves it.
 */
async function makeDirInside(root: string, segments: string[]) {
  let dir = root;
  for (const segment of segments) {
    const next = join(dir, segment);
    try {
      await mkdir(next);
    } catch (e) {
      if (errCode(e) !== "EEXIST") throw e;
    }
    dir = await realpath(next);
    if (!dir.startsWith(`${root}${sep}`)) return null;
  }
  return dir;
}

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
  const dir = await makeDirInside(dataDir, [
    ...scopeDir(scope).split("/"),
    "images",
    folder,
  ]);
  if (dir === null) return { ok: false, code: "forbidden" };
  return { ok: true, name: await createFile(dir, stem, ext, bytes) };
}
