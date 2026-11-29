import { realpath, stat } from "node:fs/promises";
import { resolve } from "node:path";

export type ResolveFileResult =
  | { ok: true; filePath: string }
  | { ok: false; status: 400 | 403 | 404 | 503; error: string };

export function decodeSafeSegment(raw: string): string | null {
  return decodeURIComponent(raw);
}

export async function resolveSafeFile(
  dataDir: string | undefined,
  rawSegments: string[],
): Promise<ResolveFileResult> {
  const decoded = rawSegments.map((s) => decodeSafeSegment(s) ?? "");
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
  const candidate = resolve(rootReal, ...decoded);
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
  if (!(await stat(targetReal)).isFile()) {
    return { ok: false, status: 404, error: "Not found" };
  }
  return { ok: true, filePath: targetReal };
}
