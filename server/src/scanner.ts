import type { Dirent } from "node:fs";
import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  npcSchema,
  type ApiDataResponse,
  type NpcRecord,
  type ValidationWarning,
  type WorldSummary,
} from "@dm-display/shared";

export type ScanResult =
  { ok: true; data: ApiDataResponse } | { ok: false; error: string };

const compareNames = (a: string, b: string): number =>
  a < b ? -1 : a > b ? 1 : 0;

async function hasScenarioFile(worldDir: string): Promise<boolean> {
  try {
    return (await lstat(join(worldDir, "scenario.md"))).isFile();
  } catch {
    return false;
  }
}

async function scanWorldNpcs(
  worldDir: string,
  world: string,
): Promise<{ npcs: NpcRecord[]; warnings: ValidationWarning[] }> {
  const npcsDir = join(worldDir, "npcs");
  let entries: Dirent[];
  try {
    if (!(await lstat(npcsDir)).isDirectory()) {
      const message = "npcs is not a directory";
      return { npcs: [], warnings: [{ world, filename: "npcs", message }] };
    }
    entries = await readdir(npcsDir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return { npcs: [], warnings: [] };
    }
    const msg = err instanceof Error ? err.message : String(err);
    return {
      npcs: [],
      warnings: [{ world, filename: "npcs", message: `Read error: ${msg}` }],
    };
  }

  const filenames = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        !entry.name.startsWith(".") &&
        entry.name.endsWith(".json"),
    )
    .map((entry) => entry.name)
    .sort(compareNames);
  const npcs: NpcRecord[] = [];
  const warnings: ValidationWarning[] = [];
  for (const filename of filenames) {
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(await readFile(join(npcsDir, filename), "utf8"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const prefix = err instanceof SyntaxError ? "Invalid JSON" : "Read error";
      warnings.push({ world, filename, message: `${prefix}: ${msg}` });
      continue;
    }
    const parsed = npcSchema.safeParse(rawJson);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((i) =>
          i.path.length
            ? `${i.path.map(String).join(".")}: ${i.message}`
            : i.message,
        )
        .join("; ");
      warnings.push({ world, filename, message });
      continue;
    }
    npcs.push({
      ...parsed.data,
      id: `${world}/${filename.slice(0, -5)}`,
      world,
      filename,
    });
  }
  return { npcs, warnings };
}

export async function scanDataDir(
  dataDir: string | undefined,
): Promise<ScanResult> {
  const dir = dataDir?.trim();
  if (!dir) {
    return { ok: false, error: "DATA_DIR is not configured" };
  }

  let entries: Dirent[];
  try {
    const info = await stat(dir);
    if (!info.isDirectory()) {
      return { ok: false, error: `DATA_DIR is not a directory: ${dir}` };
    }
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    const reason = code === "ENOENT" ? "does not exist" : "is not readable";
    return { ok: false, error: `DATA_DIR ${reason}: ${dir}` };
  }

  const worldNames = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort(compareNames);

  const worldScans = await Promise.all(
    worldNames.map(async (name) => {
      const worldDir = join(dir, name);
      const [hasScenario, npcScan] = await Promise.all([
        hasScenarioFile(worldDir),
        scanWorldNpcs(worldDir, name),
      ]);
      return { world: { name, hasScenario } satisfies WorldSummary, npcScan };
    }),
  );

  return {
    ok: true,
    data: {
      worlds: worldScans.map((w) => w.world),
      npcs: worldScans.flatMap((w) => w.npcScan.npcs),
      warnings: worldScans.flatMap((w) => w.npcScan.warnings),
    },
  };
}
