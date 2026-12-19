import { lstat } from "node:fs/promises";
import { join } from "node:path";

/** A World has a scenario when its `scenario.md` is a regular file. */
export async function hasScenarioFile(worldDir: string): Promise<boolean> {
  try {
    return (await lstat(join(worldDir, "scenario.md"))).isFile();
  } catch {
    return false;
  }
}
