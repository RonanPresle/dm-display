import type { Dirent } from "node:fs";

/** Code-unit order: the same on every machine, unlike `localeCompare`. */
export const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** A regular file that is not hidden (dotfiles are skipped everywhere). */
export const isVisibleFile = (e: Dirent) =>
  e.isFile() && !e.name.startsWith(".");

/** A visible `.json` file: the data files the scanners read. */
export const isJsonFile = (e: Dirent) =>
  isVisibleFile(e) && e.name.endsWith(".json");
