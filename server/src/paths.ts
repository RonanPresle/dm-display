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
  return { ok: true, filePath: resolve(dataDir ?? "", ...decoded) };
}
