import type { ValidationWarning } from "@dm-display/shared";

/** The file holding a scope's tracks; `world` null is Common. */
export const trackFile = (world: string | null) =>
  world === null ? "common/music.json" : `worlds/${world}/music.json`;

/** A scope whose list has warnings, which makes it read-only. */
export type ReadOnlyList = {
  world: string | null;
  path: string;
  warnings: ValidationWarning[];
};

/** Those of `scopes` whose `music.json` has warnings. */
export function readOnlyLists(
  scopes: readonly (string | null)[],
  warnings: readonly ValidationWarning[],
): ReadOnlyList[] {
  return [...new Set(scopes)].flatMap((world) => {
    const path = trackFile(world);
    const found = warnings.filter((w) => w.path === path);
    return found.length > 0 ? [{ world, path, warnings: found }] : [];
  });
}
