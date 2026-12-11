import type { Dirent } from "node:fs";
import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import {
  musicEntrySchema,
  type ApiMusicResponse,
  type MusicTrack,
  type ValidationWarning,
} from "@dm-display/shared";
import { errCode } from "./errors.ts";
import { cmp } from "./rules-scanner.ts";
import { fileWarning, schemaWarnings, warning } from "./warnings.ts";

export type MusicScanResult =
  { ok: true; data: ApiMusicResponse } | { ok: false; error: string };

const FILE = "music.json";
const SKIP = new Set(["rules", "talents"]);
const isWorld = (e: Dirent) =>
  e.isDirectory() && !e.name.startsWith(".") && !SKIP.has(e.name.toLowerCase());
const errResult = (error: string): MusicScanResult => ({ ok: false, error });

async function scanScope(dir: string, world: string | null) {
  // World names are never empty, so "" keeps global ids ("/0") distinct from
  // a world folder named "global".
  const scope = world ?? "";
  const tracks: MusicTrack[] = [];
  const warnings: ValidationWarning[] = [];
  const rel = world === null ? FILE : `${world}/${FILE}`;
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
  let entries: Dirent[];
  try {
    if (!(await stat(dir)).isDirectory())
      return errResult(`DATA_DIR is not a directory: ${dir}`);
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    const reason =
      errCode(err) === "ENOENT" ? "does not exist" : "is not readable";
    return errResult(`DATA_DIR ${reason}: ${dir}`);
  }
  const worlds = entries.filter(isWorld).map((e) => e.name);
  const scopes = await Promise.all([
    scanScope(dir, null),
    ...worlds.sort(cmp).map((w) => scanScope(join(dir, w), w)),
  ]);
  const tracks = scopes.flatMap((s) => s.tracks);
  const warnings = scopes.flatMap((s) => s.warnings);
  return { ok: true, data: { tracks, warnings } };
}
