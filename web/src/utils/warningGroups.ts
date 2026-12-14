import type { ValidationWarning } from "@dm-display/shared";

/** The warnings of one data file. */
export type WarningGroup = { path: string; warnings: ValidationWarning[] };

/** Warnings grouped by file, files in the order their first warning came. */
export function groupWarnings(warnings: ValidationWarning[]): WarningGroup[] {
  const byPath = new Map<string, ValidationWarning[]>();
  for (const w of warnings)
    byPath.set(w.path, [...(byPath.get(w.path) ?? []), w]);
  return [...byPath].map(([path, list]) => ({ path, warnings: list }));
}
