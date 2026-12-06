import { realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { errCode } from "./errors.ts";

type Err = 400 | 403 | 404 | 503;
export type ResolveFileResult =
  { ok: true; filePath: string } | { ok: false; status: Err; error: string };

const err = (status: Err, error: string): ResolveFileResult => ({
  ok: false,
  status,
  error,
});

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

export async function resolveSafeFile(
  dataDir: string | undefined,
  rawSegments: string[],
): Promise<ResolveFileResult> {
  const decoded = rawSegments.map(decodeSafeSegment);
  const segments = decoded.filter((s): s is string => s !== null);
  if (!segments.length || segments.length !== decoded.length)
    return err(400, "Invalid path");
  const dir = dataDir?.trim();
  if (!dir) return err(503, "DATA_DIR is not configured");
  let root: string;
  try {
    root = await realpath(dir);
    if (!(await stat(root)).isDirectory()) return err(503, "Invalid DATA_DIR");
  } catch {
    return err(503, "DATA_DIR is not readable");
  }
  const prefix = root.endsWith(sep) ? root : root + sep;
  const candidate = resolve(root, ...segments);
  if (!candidate.startsWith(prefix)) return err(403, "Forbidden");
  let target: string;
  try {
    target = await realpath(candidate);
  } catch (e) {
    const c = errCode(e);
    return c === "ENOENT" || c === "ENOTDIR"
      ? err(404, "Not found")
      : err(403, "Forbidden");
  }
  if (!target.startsWith(prefix)) return err(403, "Forbidden");
  return (await stat(target)).isFile()
    ? { ok: true, filePath: target }
    : err(404, "Not found");
}
