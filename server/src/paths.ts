import { realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import type { ApiError } from "@dm-display/shared";
import { apiError, errCode } from "./errors.ts";
import { openDataDir } from "./layout.ts";

type Err = 400 | 403 | 404 | 503;
export type ResolveFileResult =
  { ok: true; filePath: string } | { ok: false; status: Err; error: ApiError };

const ERR_CODES = {
  400: "invalidPath",
  403: "forbidden",
  404: "notFound",
} as const;
const err = (status: Exclude<Err, 503>): ResolveFileResult => ({
  ok: false,
  status,
  error: apiError(ERR_CODES[status], {}),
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
  if (!segments.length || segments.length !== decoded.length) return err(400);
  const open = await openDataDir(dataDir);
  if (!open.ok) return { ok: false, status: 503, error: open.error };
  const root = open.data;
  const prefix = root.endsWith(sep) ? root : root + sep;
  const candidate = resolve(root, ...segments);
  if (!candidate.startsWith(prefix)) return err(403);
  let target: string;
  try {
    target = await realpath(candidate);
  } catch (e) {
    const c = errCode(e);
    return c === "ENOENT" || c === "ENOTDIR" ? err(404) : err(403);
  }
  if (!target.startsWith(prefix)) return err(403);
  return (await stat(target)).isFile()
    ? { ok: true, filePath: target }
    : err(404);
}
