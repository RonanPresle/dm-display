import { lstat } from "node:fs/promises";
import { join } from "node:path";
import type { ApiWorldsResponse } from "@dm-display/shared";
import { listWorlds, openDataDir, WORLDS, type ScanResult } from "./layout.ts";

/** A World has a scenario when its `scenario.md` is a regular file. */
export async function hasScenarioFile(worldDir: string): Promise<boolean> {
  try {
    return (await lstat(join(worldDir, "scenario.md"))).isFile();
  } catch {
    return false;
  }
}

export async function scanWorlds(
  dataDir: string | undefined,
): Promise<ScanResult<ApiWorldsResponse>> {
  const open = await openDataDir(dataDir);
  if (!open.ok) return open;
  const { names, warnings } = await listWorlds(open.data);
  const worlds = await Promise.all(
    names.map(async (name) => ({
      name,
      hasScenario: await hasScenarioFile(join(open.data, WORLDS, name)),
    })),
  );
  return { ok: true, data: { worlds, warnings } };
}
