import { realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import type { ApiError } from "@dm-display/shared";
import { apiError, errCode } from "./errors.ts";
import { openDataDir } from "./layout.ts";

export type ResolveFileResult =
  { ok: true; filePath: string } | { ok: false; error: ApiError };

const err = (
  code: "invalidPath" | "forbidden" | "notFound",
): ResolveFileResult => ({ ok: false, error: apiError(code, {}) });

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
    return err("invalidPath");
  const open = await openDataDir(dataDir);
  if (!open.ok) return { ok: false, error: open.error };
  const root = open.data;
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
