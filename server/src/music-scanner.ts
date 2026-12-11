import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  musicEntrySchema,
  type ApiMusicResponse,
  type MusicTrack,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { COMMON, listWorlds, WORLDS } from "./layout.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

export type MusicScanResult =
  { ok: true; data: ApiMusicResponse } | { ok: false; error: string };

const FILE = "music.json";
const errResult = (error: string): MusicScanResult => ({ ok: false, error });

async function scanScope(dir: string, world: string | null) {
  // World names are never empty, so "" keeps global ids ("/0") distinct from
  // a world folder named "global".
  const scope = world ?? "";
  const tracks: MusicTrack[] = [];
  const warnings: ValidationWarning[] = [];
  const rel =
    world === null ? `${COMMON}/${FILE}` : `${WORLDS}/${world}/${FILE}`;
  const fail = (w: ValidationWarning) => ({ tracks, warnings: [w] });
  const path = join(dir, FILE);
  let raw: unknown;
  try {
    if (!(await lstat(path)).isFile())
      return fail(warning(rel, "notAFile", {}));
    raw = JSON.parse(await readFile(path, "utf8"));
  } catch (err) {
    if (errCode(err) === "ENOENT") return { tracks, warnings };
    return fail(fileWarning(rel, err));
  }
  if (!Array.isArray(raw)) return fail(warning(rel, "expectedArray", {}));
  for (const [i, item] of raw.entries()) {
    const p = musicEntrySchema.safeParse(item);
    if (!p.success) warnings.push(...schemaWarnings(rel, p.error, [i]));
    else tracks.push({ id: `${scope}/${i}`, ...p.data, world });
  }
  return { tracks, warnings };
}

export async function scanMusicDataDir(
  dataDir: string | undefined,
): Promise<MusicScanResult> {
  const dir = dataDir?.trim();
  if (!dir) return errResult("DATA_DIR is not configured");
  try {
    if (!(await stat(dir)).isDirectory())
      return errResult(`DATA_DIR is not a directory: ${dir}`);
    await readdir(dir);
  } catch (err) {
    const reason =
      errCode(err) === "ENOENT" ? "does not exist" : "is not readable";
    return errResult(`DATA_DIR ${reason}: ${dir}`);
  }
  const worlds = await listWorlds(dir);
  const scopes = await Promise.all([
    scanScope(join(dir, COMMON), null),
    ...worlds.names.map((w) => scanScope(join(dir, WORLDS, w), w)),
  ]);
  const tracks = scopes.flatMap((s) => s.tracks);
  const warnings = [...worlds.warnings, ...scopes.flatMap((s) => s.warnings)];
  return { ok: true, data: { tracks, warnings } };
}
