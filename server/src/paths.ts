import { realpath, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";

export type ResolveFileResult =
  | { ok: true; filePath: string }
  | { ok: false; status: 400 | 403 | 404 | 503; error: string };

export function decodeSafeSegment(raw: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (
    !decoded ||
    decoded.startsWith(".") ||
    decoded.includes("..") ||
    /[/\\\0]/.test(decoded)
  ) {
    return null;
  }
  return decoded;
}

export async function resolveSafeFile(
  dataDir: string | undefined,
  rawSegments: string[],
): Promise<ResolveFileResult> {
  if (rawSegments.length === 0) {
    return { ok: false, status: 400, error: "Invalid path segment" };
  }
  const decoded: string[] = [];
  for (const raw of rawSegments) {
    const seg = decodeSafeSegment(raw);
    if (seg === null) {
      return { ok: false, status: 400, error: "Invalid path segment" };
    }
    decoded.push(seg);
  }
  const dir = dataDir?.trim();
  if (!dir) {
    return { ok: false, status: 503, error: "DATA_DIR is not configured" };
  }
  let rootReal: string;
  try {
    rootReal = await realpath(dir);
    if (!(await stat(rootReal)).isDirectory()) {
      return { ok: false, status: 503, error: "DATA_DIR is not a directory" };
    }
  } catch {
    return { ok: false, status: 503, error: "DATA_DIR is not readable" };
  }
  const rootPrefix = rootReal.endsWith(sep) ? rootReal : rootReal + sep;
  const candidate = resolve(rootReal, ...decoded);
  if (!candidate.startsWith(rootPrefix)) {
    return { ok: false, status: 403, error: "Forbidden" };
  }
  let targetReal: string;
  try {
    targetReal = await realpath(candidate);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      return { ok: false, status: 404, error: "Not found" };
    }
    return { ok: false, status: 403, error: "Forbidden" };
  }
  if (!targetReal.startsWith(rootPrefix)) {
    return { ok: false, status: 403, error: "Forbidden" };
  }
  if (!(await stat(targetReal)).isFile()) {
    return { ok: false, status: 404, error: "Not found" };
  }
  return { ok: true, filePath: targetReal };
}
