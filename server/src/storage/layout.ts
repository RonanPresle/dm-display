import { lstat, readdir, realpath, stat } from "node:fs/promises";
import { join, sep } from "node:path";
import type { ApiError, ValidationWarning } from "@dm-display/shared";
import { apiError, errCode } from "./errors.ts";
import { fileWarning, warning } from "./warnings.ts";

/** DATA_DIR holds only these two folders (ADR 0002). */
export const COMMON = "common";
export const WORLDS = "worlds";

/** Folders and files relative to DATA_DIR, as warnings name them (ADR 0002). */
export const RULES_DIR = `${COMMON}/rules`;
export const TALENTS_FILE = `${COMMON}/talents.json`;
export const SKILLS_FILE = `${COMMON}/skills.json`;
export const ILLUSTRATIONS_FILE = "illustrations.json";
export const MUSIC_FILE = "music.json";

/** Common or one World: where a catalog, a Scenario or images live. */
export type Scope = { kind: "common" } | { kind: "world"; name: string };
export const COMMON_SCOPE: Scope = { kind: "common" };
/** The scope of a world name, Common being `null` (as in the API). */
export const scopeOf = (world: string | null): Scope =>
  world === null ? COMMON_SCOPE : { kind: "world", name: world };
/** The world name of a scope, `null` for Common (as in the API). */
export const scopeWorld = (scope: Scope): string | null =>
  scope.kind === "world" ? scope.name : null;
/** A scope's folder relative to DATA_DIR: `common` or `worlds/<world>`. */
export const scopeDir = (scope: Scope) =>
  scope.kind === "common" ? COMMON : `${WORLDS}/${scope.name}`;
/** A file of a scope, relative to DATA_DIR, as warnings name it. */
export const scopePath = (scope: Scope, file: string) =>
  `${scopeDir(scope)}/${file}`;
/** A catalog's path relative to DATA_DIR; `world` is null for Common. */
export const illustrationsCatalog = (world: string | null) =>
  scopePath(scopeOf(world), ILLUSTRATIONS_FILE);
export const npcsDir = (world: string) => `${WORLDS}/${world}/npcs`;

/** True when `file` is a regular file inside the scope's `images/` folder. */
export async function imageExists(
  dataDir: string,
  scope: Scope,
  file: string,
): Promise<{ found: boolean; escapes: boolean }> {
  const dir = join(dataDir, scopeDir(scope), "images");
  try {
    const target = await realpath(join(dir, file));
    const root = `${await realpath(dir)}${sep}`;
    if (!target.startsWith(root)) return { found: false, escapes: true };
    return { found: (await stat(target)).isFile(), escapes: false };
  } catch {
    return { found: false, escapes: false };
  }
}

/** Why DATA_DIR itself cannot be used. */
export type DataDirCode =
  | "dataDirNotConfigured"
  | "dataDirMissing"
  | "dataDirNotDirectory"
  | "dataDirUnreadable";

/** A resource read from DATA_DIR, or the error that stopped it. */
export type ScanResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError & { code: DataDirCode } };

const dataDirError = (code: DataDirCode) =>
  ({ ok: false, error: apiError(code, {}) }) as const;

/**
 * Checks that DATA_DIR is set and is a readable folder, and returns its real
 * path. Every endpoint fails the same way when it is not.
 */
export async function openDataDir(
  dataDir: string | undefined,
): Promise<ScanResult<string>> {
  const dir = dataDir?.trim();
  if (!dir) return dataDirError("dataDirNotConfigured");
  try {
    const root = await realpath(dir);
    if (!(await stat(root)).isDirectory())
      return dataDirError("dataDirNotDirectory");
    await readdir(root);
    return { ok: true, data: root };
  } catch (err) {
    return dataDirError(
      errCode(err) === "ENOENT" ? "dataDirMissing" : "dataDirUnreadable",
    );
  }
}

/** Every folder under `worlds/` is a World; hidden entries are skipped. */
export async function listWorlds(
  dataDir: string,
): Promise<{ names: string[]; warnings: ValidationWarning[] }> {
  const dir = join(dataDir, WORLDS);
  try {
    if (!(await lstat(dir)).isDirectory())
      return { names: [], warnings: [warning(WORLDS, "notADirectory", {})] };
    const entries = await readdir(dir, { withFileTypes: true });
    const names = entries
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name);
    return { names: names.sort(), warnings: [] };
  } catch (err) {
    const warnings =
      errCode(err) === "ENOENT" ? [] : [fileWarning(WORLDS, err)];
    return { names: [], warnings };
  }
}
