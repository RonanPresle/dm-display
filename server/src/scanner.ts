import type { ApiDataResponse } from "@dm-display/shared";

export type ScanResult =
  { ok: true; data: ApiDataResponse } | { ok: false; error: string };

export async function scanDataDir(
  _dataDir: string | undefined,
): Promise<ScanResult> {
  return { ok: true, data: { worlds: [], npcs: [], warnings: [] } };
}
