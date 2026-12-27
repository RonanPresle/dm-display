import { realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { errCode } from "./errors.ts";

/** Why a file of DATA_DIR cannot be served. */
export type FileCode = "forbidden" | "notFound";
export type ResolveFileResult =
  { ok: true; filePath: string } | { ok: false; code: FileCode };

const err = (code: FileCode): ResolveFileResult => ({ ok: false, code });

export function decodeSafeSegment(raw: string): string | null {
  try {
    const d = decodeURIComponent(raw);
    return !d || d.startsWith(".") || d.includes("..") || /[/\\\0]/.test(d)
      ? null
      : d;
  } catch {
    return null;
  }
}

/**
 * The real path of the file at `segments` (each one decoded and safe) under
 * `root`, the real path `openDataDir` gave. A symlink may not leave it.
 */
export async function resolveFile(
  root: string,
  segments: string[],
): Promise<ResolveFileResult> {
  const prefix = root.endsWith(sep) ? root : root + sep;
  const candidate = resolve(root, ...segments);
  if (!candidate.startsWith(prefix)) return err("forbidden");
  let target: string;
  try {
    target = await realpath(candidate);
  } catch (e) {
    const c = errCode(e);
    return c === "ENOENT" || c === "ENOTDIR"
      ? err("notFound")
      : err("forbidden");
  }
  if (!target.startsWith(prefix)) return err("forbidden");
  return (await stat(target)).isFile()
    ? { ok: true, filePath: target }
    : err("notFound");
}
