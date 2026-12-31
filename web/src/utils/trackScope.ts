import type { TrackScope, ValidationWarning } from "@dm-display/shared";

/** A scope as a `<select>` holds it: Common is the empty value. */
export const scopeValue = (world: TrackScope) => world ?? "";
export const valueScope = (value: string): TrackScope => value || null;

/** The file holding a scope's tracks. */
export const trackFile = (world: TrackScope) =>
  world === null ? "common/music.json" : `worlds/${world}/music.json`;

/** A scope whose list has warnings, which makes it read-only. */
export type ReadOnlyList = {
  world: TrackScope;
  path: string;
  warnings: ValidationWarning[];
};

/** Those of `scopes` whose `music.json` has warnings. */
export function readOnlyLists(
  scopes: readonly TrackScope[],
  warnings: readonly ValidationWarning[],
): ReadOnlyList[] {
  return [...new Set(scopes)].flatMap((world) => {
    const path = trackFile(world);
    const found = warnings.filter((w) => w.path === path);
    return found.length > 0 ? [{ world, path, warnings: found }] : [];
  });
}
