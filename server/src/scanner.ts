import type { ApiDataResponse } from "@dm-display/shared";

export type ScanResult =
  { ok: true; data: ApiDataResponse } | { ok: false; error: string };

export async function scanDataDir(
  dataDir: string | undefined,
): Promise<ScanResult> {
  const dir = dataDir?.trim();
  if (!dir) {
    return { ok: false, error: "DATA_DIR is not configured" };
  }
  return { ok: true, data: { worlds: [], npcs: [], warnings: [] } };
}
