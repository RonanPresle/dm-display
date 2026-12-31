/** The one place the server creates folders in DATA_DIR. */
import { mkdir, realpath } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { errCode } from "./errors.ts";

/**
 * Creates the folders from `dataDir` down to `dir` one level at a time,
 * following symlinks, and gives the real path of `dir`. Gives `null`, having
 * created nothing outside `dataDir`, as soon as one of them leaves it.
 */
export async function makeDirInside(dataDir: string, dir: string) {
  const root = await realpath(dataDir);
  let real = root;
  for (const segment of relative(dataDir, dir).split(sep).filter(Boolean)) {
    const next = join(real, segment);
    try {
      await mkdir(next);
    } catch (e) {
      if (errCode(e) !== "EEXIST") throw e;
    }
    real = await realpath(next);
    if (!real.startsWith(`${root}${sep}`)) return null;
  }
  return real;
}

/** `makeDirInside` for a write that has no answer for a folder outside. */
export async function ensureDirInside(dataDir: string, dir: string) {
  if ((await makeDirInside(dataDir, dir)) === null)
    throw new Error(`${dir} leads outside DATA_DIR`);
}
