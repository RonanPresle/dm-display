/** Writing the image files of a scope (ADR 0004, 0007). */
import { join } from "node:path";
import { makeDirInside } from "./dirs.ts";
import { scopeDir, type Scope } from "./layout.ts";
import { createFile } from "./writer.ts";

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
  const dir = await makeDirInside(
    dataDir,
    join(dataDir, scopeDir(scope), "images", folder),
  );
  if (dir === null) return { ok: false, code: "forbidden" };
  return { ok: true, name: await createFile(dataDir, dir, stem, ext, bytes) };
}
